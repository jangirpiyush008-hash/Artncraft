// Art & Craft static site generator.
// Usage: node src/build.mjs [--production] [--out dir]
import { readFile, writeFile, mkdir, readdir, rm, cp, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Marked } from "marked";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const PRODUCTION = args.includes("--production");
// Test-only escape hatch used by tests/audit.mjs to inspect production markup in a scratch dir.
const SKIP_CONFIRM = args.includes("--unsafe-skip-confirmation-for-tests");
const OUT = path.resolve(ROOT, args.includes("--out") ? args[args.indexOf("--out") + 1] : "dist");

const config = (await import(pathToFileURL(path.join(ROOT, "site.config.mjs")).href + `?t=${Date.now()}`)).default;

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const slugify = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&[a-z]+;/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const stripTags = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const fmtDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const isoDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : (() => { throw new Error(`Bad date: ${d}`); })();
// Typographic quotes and apostrophes for display text.
const typo = (s) => String(s).replace(/(\w)'(\w)/g, "$1\u2019$2").replace(/(\w)'(?=\s|$|[.,;:!?)])/g, "$1\u2019").replace(/(^|[\s(])'(?=\w)/g, "$1\u2018").replace(/(^|[\s(])"(?=\S)/g, "$1\u201c").replace(/"/g, "\u201d");
const hash = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);

const SITE = config.siteUrl.replace(/\/+$/, "");
const SITE_HOST = new URL(SITE).host;
const abs = (p) => SITE + p;
const email = config.publisherEmail;
const editorialEmail = config.editorialEmail || email;
const privacyEmail = config.privacyEmail || email;
const A = config.publisherAddress;

// ---------------------------------------------------------------- production gate
const problems = [];
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(SITE)) problems.push(`siteUrl must be an https:// origin without a path (got ${SITE})`);
if (/(^|\.)example\.(com|org|net)$/i.test(SITE_HOST)) problems.push("siteUrl is still the example.com placeholder");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push(`publisherEmail is not a valid address: "${email}"`);
if (!config.emailConfirmed) problems.push(`publisherEmail "${email}" has not been confirmed by the owner (supplied as "${config.publisherEmailAsSupplied}")`);
if (!config.addressConfirmed) problems.push("publisherAddress has not been confirmed by the owner");
if (PRODUCTION && problems.length && !SKIP_CONFIRM) {
  console.error("\nProduction build blocked. Resolve these items in site.config.mjs:\n" + problems.map((p) => "  - " + p).join("\n") + "\n");
  process.exit(1);
}
const PREVIEW = !PRODUCTION;

// ---------------------------------------------------------------- content loading
async function loadDir(dir) {
  const files = (await readdir(path.join(ROOT, dir))).filter((f) => f.endsWith(".md")).sort();
  return Promise.all(files.map(async (f) => {
    const raw = await readFile(path.join(ROOT, dir, f), "utf8");
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(`${dir}/${f}: missing front matter`);
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { throw new Error(`${dir}/${f}: invalid JSON front matter: ${e.message}`); }
    if (data.slug !== f.replace(/\.md$/, "")) throw new Error(`${dir}/${f}: slug "${data.slug}" does not match file name`);
    return { ...data, body: m[2].trim(), file: `${dir}/${f}` };
  }));
}

const categories = (await loadDir("content/categories")).sort((a, b) => a.order - b.order);
const pages = await loadDir("content/pages");
const articles = await loadDir("content/articles");
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const artBySlug = Object.fromEntries(articles.map((a) => [a.slug, a]));
const pageBySlug = Object.fromEntries(pages.map((p) => [p.slug, p]));

// Article display order (homepage featured first, then the rest).
const ORDER = [
  "watercolor-painting-for-beginners", "creative-paper-crafts-at-home", "essential-art-supplies-for-beginners", "diy-home-decor-recycled-materials",
  "beginner-acrylic-painting-techniques", "easy-paper-flower-tutorial", "pottery-and-air-dry-clay-for-beginners", "drawing-and-sketching-techniques",
  "homemade-greeting-card-ideas", "introduction-to-mixed-media-art", "beginner-fabric-painting-projects", "color-theory-for-art-projects",
];
const FEATURED = ORDER.slice(0, 4);
articles.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));

// ---------------------------------------------------------------- markdown
function makeMarked() {
  const used = new Set();
  const toc = [];
  const md = new Marked({ gfm: true });
  md.use({
    walkTokens(t) { if ((t.type === "text" || t.type === "strong" || t.type === "em") && !t.tokens?.length) t.text = typo(t.text); if (t.type === "text" && t.tokens?.length === 0) t.text = typo(t.text); },
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        let id = slugify(stripTags(inner)) || "section";
        let n = 2; const base = id;
        while (used.has(id)) id = `${base}-${n++}`;
        used.add(id);
        if (depth === 2) toc.push({ id, text: stripTags(inner) });
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
    },
  });
  return { md, toc };
}

const replaceTokens = (text) => text
  .replace(/\{\{publisherBlock\}\}/g, `<address>\n${esc(config.publisherName)}<br>\n${addressLines().join("<br>\n")}<br>\nEmail: ${mailto(email)}\n</address>`)
  .replace(/\{\{emailBlock\}\}/g, `<p>General enquiries, tutorial questions and corrections: ${mailto(email)}</p>`)
  .replace(/\{\{addressBlock\}\}/g, `<address>\n${esc(config.publisherName)}<br>\n${addressLines().join("<br>\n")}\n</address>`)
  .replace(/\{\{editorialBlock\}\}/g, `<p>Send editorial questions and correction requests to ${mailto(editorialEmail)}. Please put “Correction” in the subject line and include the page address.</p>`)
  .replace(/\{\{privacyBlock\}\}/g, `<p>For privacy questions or requests, email ${mailto(privacyEmail)} with the subject line “Privacy request”, or write to us at:</p>\n<address>\n${esc(config.publisherName)}<br>\n${addressLines().join("<br>\n")}\n</address>`)
  .replace(/\{\{launchDateLong\}\}/g, fmtDate(config.launchDate))
  .replace(/\{\{siteHost\}\}/g, esc(SITE_HOST).replace(/\./g, "&#46;")) // entity-encoded dots stop Markdown autolinking
  .replace(/\{\{copyrightOwner\}\}/g, esc(config.copyrightOwner));
function addressLines() { return [esc(A.streetAddress), `${esc(A.addressLocality)}, ${esc(A.addressRegion)} ${esc(A.postalCode)}`, A.addressCountry === "US" ? "United States" : esc(A.addressCountry)]; }
function mailto(e) { return `<a href="mailto:${esc(e)}">${esc(e)}</a>`; }

// ---------------------------------------------------------------- enrich articles
for (const a of articles) {
  for (const k of ["title", "slug", "category", "metaTitle", "metaDescription", "excerpt", "primaryKeyword", "related", "materials"]) {
    if (!a[k] || (Array.isArray(a[k]) && !a[k].length)) throw new Error(`${a.file}: missing ${k}`);
  }
  if (!catBySlug[a.category]) throw new Error(`${a.file}: unknown category ${a.category}`);
  for (const r of a.related) if (!artBySlug[r]) throw new Error(`${a.file}: unknown related slug ${r}`);
  if (/^#\s/m.test(a.body)) throw new Error(`${a.file}: body must not contain an H1`);
  const { md, toc } = makeMarked();
  a.html = md.parse(a.body);
  a.toc = toc;
  a.text = stripTags(a.html);
  a.words = a.text.split(/\s+/).filter(Boolean).length;
  a.readingMinutes = Math.max(1, Math.round(a.words / 230));
  a.published = isoDate(a.published || config.contentDate);
  a.updated = isoDate(a.updated || a.published);
  a.url = `/${a.slug}/`;
  a.author = config.publisherName;
  a.image = a.image || a.slug;
  // Introduction = everything before the first H2.
  a.introHtml = a.html.split(/<h2[\s>]/)[0].trim();
}

// ---------------------------------------------------------------- images
const imgManifestPath = path.join(ROOT, "public/images/manifest.json");
let images;
try { images = JSON.parse(await readFile(imgManifestPath, "utf8")); }
catch { const { buildImages } = await import("./images.mjs"); images = await buildImages(); }
const { categoryImage } = await import("./photos.mjs");
for (const c of categories) c.image = categoryImage[c.slug] || c.image;
for (const x of [...articles.map((a) => a.image), ...categories.map((c) => c.image), "hero"]) {
  if (!images[x]) throw new Error(`Missing photo "${x}". Run npm run images.`);
}

function img(name, { sizes = "100vw", eager = false, cls = "", alt } = {}) {
  const m = images[name];
  const srcset = m.widths.map((w) => `/images/${name}-${w}.webp ${w}w`).join(", ");
  return `<img src="/images/${name}-800.webp" srcset="${srcset}" sizes="${sizes}" width="${m.width}" height="${m.height}" alt="${esc(alt ?? m.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ""}>`;
}

// ---------------------------------------------------------------- assets
await rm(OUT, { recursive: true, force: true });
await mkdir(path.join(OUT, "assets"), { recursive: true });
const css = await readFile(path.join(ROOT, "src/assets/site.css"));
const js = await readFile(path.join(ROOT, "src/assets/site.js"));
const cssName = `site.${hash(css)}.css`, jsName = `site.${hash(js)}.js`;
await writeFile(path.join(OUT, "assets", cssName), css);
await writeFile(path.join(OUT, "assets", jsName), js);
await cp(path.join(ROOT, "public"), OUT, { recursive: true, filter: (src) => !src.endsWith("manifest.json") });

// Brand mark, favicon and organization logo (original artwork).
const MARK = (s = 34) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="24" cy="26" r="17" fill="#B8644A"/><circle cx="40" cy="26" r="17" fill="#8FA58A" opacity=".9"/><circle cx="32" cy="40" r="17" fill="#D2A64B" opacity=".85"/></svg>`;
const markFile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#FAF6EF"/><circle cx="24" cy="26" r="15" fill="#B8644A"/><circle cx="40" cy="26" r="15" fill="#8FA58A" opacity=".9"/><circle cx="32" cy="40" r="15" fill="#D2A64B" opacity=".85"/></svg>`;
await writeFile(path.join(OUT, "favicon.svg"), markFile);
await sharp(Buffer.from(markFile)).resize(180, 180).png().toFile(path.join(OUT, "apple-touch-icon.png"));
await sharp(Buffer.from(markFile)).resize(48, 48).png().toFile(path.join(OUT, "favicon-48.png"));
await sharp(Buffer.from(markFile)).resize(512, 512).png().toFile(path.join(OUT, "images/logo-512.png"));
await writeFile(path.join(OUT, "site.webmanifest"), JSON.stringify({ name: config.siteName, short_name: config.siteName, icons: [{ src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }, { src: "/images/logo-512.png", sizes: "512x512", type: "image/png" }], theme_color: "#FAF6EF", background_color: "#FAF6EF", display: "browser" }, null, 2));

// The only inline script: marks JS availability before first paint (prevents menu layout shift).
const INLINE_JS = `document.documentElement.classList.add("js")`;
const INLINE_HASH = createHash("sha256").update(INLINE_JS).digest("base64");
// Google Tag Manager (owner-supplied container). Consent defaults run first, then the
// owner's snippet exactly as supplied. Both inline scripts are allowed by CSP hash.
const GTM_ID = config.analytics?.provider === "gtm" ? config.analytics.containerId : null;
if (GTM_ID && !/^GTM-[A-Z0-9]+$/.test(GTM_ID)) throw new Error(`Invalid GTM container id ${GTM_ID}`);
const CONSENT_JS = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",functionality_storage:"granted",security_storage:"granted",wait_for_update:500});try{if(localStorage.getItem("ac-consent")==="granted"){gtag("consent","update",{analytics_storage:"granted"});}}catch(e){}`;
const GTM_INLINE = `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
`;
const sha = (s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const GTM_HEAD = GTM_ID ? `<script>${CONSENT_JS}</script>
<script async src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}"></script>
<script>${GTM_INLINE}</script>
` : "";
const G_SRC = GTM_ID ? " https://www.googletagmanager.com" : "";
const G_CONNECT = GTM_ID ? " https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com" : "";
const CSP = `default-src 'self'; script-src 'self' 'sha256-${INLINE_HASH}'${GTM_ID ? ` ${sha(CONSENT_JS)} ${sha(GTM_INLINE)}` : ""}${G_SRC}; style-src 'self'; img-src 'self' data:${G_CONNECT}; font-src 'self'; connect-src 'self'${G_CONNECT}; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`;

// ---------------------------------------------------------------- JSON-LD
const ORG_ID = `${SITE}/#organization`, WEBSITE_ID = `${SITE}/#website`;
const orgNode = () => ({
  "@type": "Organization", "@id": ORG_ID, name: config.publisherName, url: SITE + "/",
  logo: { "@type": "ImageObject", url: abs("/images/logo-512.png"), width: 512, height: 512 },
  email: email,
  address: { "@type": "PostalAddress", ...A },
  ...(config.socialProfiles.length ? { sameAs: config.socialProfiles.map((s) => s.url) } : {}),
});
const websiteNode = () => ({ "@type": "WebSite", "@id": WEBSITE_ID, url: SITE + "/", name: config.siteName, description: config.tagline, inLanguage: config.language, publisher: { "@id": ORG_ID } });
const breadcrumbNode = (url, trail) => ({ "@type": "BreadcrumbList", "@id": abs(url) + "#breadcrumb", itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, ...(t.url ? { item: abs(t.url) } : {}) })) });
const webPageNode = (url, { type = "WebPage", name, description, crumbs = true, extra = {} }) => ({ "@type": type, "@id": abs(url) + "#webpage", url: abs(url), name, description, inLanguage: config.language, isPartOf: { "@id": WEBSITE_ID }, ...(crumbs ? { breadcrumb: { "@id": abs(url) + "#breadcrumb" } } : {}), ...extra });
const ldScript = (nodes) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c")}</script>`;

// ---------------------------------------------------------------- layout
const NAV = [
  { name: "Home", url: "/" },
  { name: "Art Techniques", url: "/art-techniques/" },
  { name: "DIY Projects", url: "/diy-projects/" },
  { name: "Paper Crafts", url: "/paper-crafts/" },
  { name: "Painting", url: "/painting/" },
  { name: "Creative Ideas", url: "/creative-ideas/" },
  { name: "Art Supplies", url: "/art-supplies/" },
  { name: "About Us", url: "/about/" },
  { name: "Search", url: "/search/", icon: true },
];
const ICON_SEARCH = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>`;
const ICON_CHEV = `<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

const brand = () => `<a class="brand" href="/">${MARK()}<span class="brand-name">Art <span>&amp;</span> Craft</span></a>`;

function header(current) {
  return `<header class="site-header">
  <div class="wrap header-inner">
    ${brand()}
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span class="bars" aria-hidden="true"></span>Menu</button>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>
${NAV.map((n) => `        <li><a href="${n.url}"${n.url === current ? ' aria-current="page"' : ""}>${n.icon ? ICON_SEARCH : ""}${n.name}</a></li>`).join("\n")}
      </ul>
    </nav>
  </div>
</header>`;
}

function footer() {
  const year = new Date(config.launchDate).getUTCFullYear();
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        ${brand()}
        <p>${esc(config.tagline)}. An independent educational publication for makers of every skill level.</p>
        <address>${esc(config.publisherName)}<br>${addressLines().join("<br>")}<br>${mailto(email)}</address>
      </div>
      <nav aria-label="Categories">
        <h2>Explore</h2>
        <ul>
${categories.map((c) => `          <li><a href="/${c.slug}/">${esc(c.name)}</a></li>`).join("\n")}
        </ul>
      </nav>
      <nav aria-label="About Art &amp; Craft">
        <h2>About</h2>
        <ul>
          <li><a href="/about/">About Us</a></li>
          <li><a href="/contact/">Contact Us</a></li>
          <li><a href="/editorial-standards/">Editorial Standards</a></li>
          <li><a href="/advertising-disclosure/">Advertising Disclosure</a></li>
        </ul>
      </nav>
      <nav aria-label="Legal">
        <h2>Legal</h2>
        <ul>
          <li><a href="/privacy-policy/">Privacy Policy</a></li>
          <li><a href="/terms-and-conditions/">Terms and Conditions</a></li>
          <li><a href="/cookie-policy/">Cookie Policy</a></li>
        </ul>
      </nav>
    </div>
    <div class="footer-bottom">
      <p>&copy; ${year} ${esc(config.copyrightOwner)}. All rights reserved.</p>
      <p>${GTM_ID ? 'Analytics only with your consent. <button type="button" class="link-button" data-cookie-settings>Cookie settings</button>' : "No cookies, no trackers, no advertising."}</p>
    </div>
  </div>
</footer>`;
}

function layout({ url, title, description, body, ld, ogType = "website", ogImage = "hero", ogImageAlt, noindex = false, article = null }) {
  if (!title || !description) throw new Error(`Missing title/description for ${url}`);
  const canonical = abs(url);
  const robots = noindex || PREVIEW ? `<meta name="robots" content="noindex${PREVIEW ? ", nofollow" : ", follow"}">\n` : "";
  const preview = PREVIEW ? `<aside class="preview-note" aria-label="Preview notice"><div class="wrap"><p><strong>Preview build.</strong> Not for publication: the domain, publisher email and postal address are awaiting owner confirmation.</p></div></aside>` : "";
  return `<!doctype html>
<html lang="${config.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${robots}<meta name="theme-color" content="#FAF6EF">
<script>${INLINE_JS}</script>
${GTM_HEAD}<link rel="preload" href="/fonts/fraunces-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/${cssName}">
<script src="/assets/${jsName}" defer></script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:site_name" content="${esc(config.siteName)}">
<meta property="og:locale" content="${config.locale}">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs(`/images/${ogImage}-og.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogImageAlt || images[ogImage].alt)}">
<meta name="twitter:card" content="summary_large_image">
${article ? `<meta property="article:published_time" content="${article.published}">
<meta property="article:modified_time" content="${article.updated}">
<meta property="article:section" content="${esc(catBySlug[article.category].name)}">
` : ""}${config.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(config.googleSiteVerification)}">\n` : ""}${ldScript(ld)}
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
${preview}
${header(url)}
<main id="main">
${body}
</main>
${footer()}
${GTM_ID ? consentBanner() : ""}
</body>
</html>
`;
}

function consentBanner() {
  return `<section class="consent" id="consent" aria-label="Cookie consent" hidden>
  <div class="wrap consent-inner">
    <p>We would like to use Google analytics cookies to understand which tutorials are useful. They are only set if you accept. <a href="/cookie-policy/">Cookie Policy</a></p>
    <div class="consent-actions">
      <button type="button" class="btn btn-outline" data-consent="denied">Reject</button>
      <button type="button" class="btn btn-primary" data-consent="granted">Accept</button>
    </div>
  </div>
</section>`;
}

function breadcrumbs(trail) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${trail.map((t, i) => i === trail.length - 1 ? `<li><span aria-current="page">${esc(t.name)}</span></li>` : `<li><a href="${t.url}">${esc(t.name)}</a></li>`).join("")}</ol></nav>`;
}

// ---------------------------------------------------------------- components
function expanderPanel(a) {
  if (config.homepageExpansion === "full") {
    const demoted = a.html.replace(/<(\/?)h3/g, "<$1h5").replace(/<(\/?)h2/g, "<$1h4").replace(/ id="[^"]*"/g, "");
    return `<div class="expander-panel prose">${demoted}<p><a class="btn btn-primary" href="${a.url}">Read Full Article ${ICON_ARROW}</a></p></div>`;
  }
  return `<div class="expander-panel">
              ${a.introHtml}
              <div class="expander-cols">
                <div>
                  <h4>What you’ll need</h4>
                  <ul>${a.materials.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
                </div>
                <div>
                  <h4>Inside this guide</h4>
                  <ul>${a.toc.map((t) => `<li><a href="${a.url}#${t.id}">${esc(typo(t.text))}</a></li>`).join("")}</ul>
                </div>
              </div>
              <p><a class="btn btn-primary" href="${a.url}">Read Full Article ${ICON_ARROW}</a></p>
            </div>`;
}

function card(a, { expander = false, sizes = "(min-width: 1180px) 380px, (min-width: 700px) 50vw, 100vw", hLevel = 3 } = {}) {
  const cat = catBySlug[a.category];
  const h = `h${hLevel}`;
  return `<article class="card">
          <a class="card-media" href="${a.url}" tabindex="-1" aria-hidden="true">${img(a.image, { sizes, alt: "" })}</a>
          <div class="card-body">
            <p class="kicker"><a href="/${cat.slug}/">${esc(cat.name)}</a></p>
            <${h}><a href="${a.url}">${esc(typo(a.title))}</a></${h}>
            <p class="card-desc">${esc(typo(a.excerpt))}</p>
            <p class="meta"><span>${a.readingMinutes} min read</span><span>Updated <time datetime="${a.updated}">${fmtDate(a.updated)}</time></span></p>
            ${expander ? `<details class="expander" name="home-articles">
              <summary><span class="label-open">Read Article</span><span class="label-close">Close Preview</span>${ICON_CHEV}<span class="visually-hidden">: ${esc(typo(a.title))}</span></summary>
              ${expanderPanel(a)}
            </details>` : `<div class="card-actions"><a class="btn btn-outline" href="${a.url}">Read Article<span class="visually-hidden">: ${esc(typo(a.title))}</span> ${ICON_ARROW}</a></div>`}
          </div>
        </article>`;
}

// ---------------------------------------------------------------- pages
const routes = []; // { url, lastmod, indexable }
async function emit(url, html, { lastmod, indexable = true } = {}) {
  const file = url === "/404.html" ? path.join(OUT, "404.html") : path.join(OUT, url, "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  routes.push({ url, lastmod, indexable });
}
const maxDate = (ds) => ds.sort().at(-1);
const articlesIn = (slug) => articles.filter((a) => a.category === slug || (a.secondaryCategories || []).includes(slug));

// ---- Home
{
  const featured = FEATURED.map((s) => artBySlug[s]);
  const latest = [...articles].filter((a) => !FEATURED.includes(a.slug)).sort((a, b) => b.published.localeCompare(a.published) || ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  const TOPICS = [
    { name: "Watercolor", desc: "Washes, layering and a first landscape", url: "/watercolor-painting-for-beginners/" },
    { name: "Acrylic", desc: "Blocking in, blending and texture", url: "/beginner-acrylic-painting-techniques/" },
    { name: "Paper Crafts", desc: "Folding, cutting and paper flowers", url: "/paper-crafts/" },
    { name: "DIY Home Decor", desc: "Handmade pieces for every room", url: "/diy-projects/" },
    { name: "Pottery & Clay", desc: "Pinch pots, coils and slabs", url: "/pottery-clay/" },
    { name: "Drawing & Sketching", desc: "Shapes, contour and shading", url: "/drawing-sketching/" },
    { name: "Fabric Crafts", desc: "Painted totes, tees and pillows", url: "/beginner-fabric-painting-projects/" },
    { name: "Mixed Media", desc: "Collage, layers and transfers", url: "/mixed-media/" },
    { name: "Creative Recycling", desc: "Jars, cans and cardboard reborn", url: "/diy-home-decor-recycled-materials/" },
  ];
  const title = "Art & Craft: Art Tutorials, DIY Projects & Creative Ideas";
  const description = "Practical art tutorials, inspiring DIY projects and creative ideas for beginners and makers, from watercolor and acrylic to paper crafts, clay and drawing.";
  const body = `
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div>
      <p class="eyebrow">Art, craft &amp; DIY for every skill level</p>
      <h1 id="hero-title">Discover the Joy of Creating</h1>
      <p class="hero-text">Explore practical art tutorials, inspiring DIY projects and creative ideas to bring your imagination to life.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/creative-ideas/">Explore Creative Ideas ${ICON_ARROW}</a>
        <a class="btn btn-outline" href="#featured">Featured Articles</a>
      </div>
    </div>
    <figure>${img("hero", { eager: true, sizes: "(min-width: 820px) 600px, 100vw" })}</figure>
  </div>
</section>

<section class="section" id="featured" aria-labelledby="featured-title">
  <div class="wrap">
    <div class="section-head">
      <div><h2 id="featured-title">Featured Articles</h2><p>Open any article for a quick preview, or go straight to the full guide.</p></div>
      <a class="section-link" href="/creative-ideas/">All tutorials</a>
    </div>
    <div class="card-grid card-grid-featured">
        ${featured.map((a) => card(a, { expander: true, sizes: "(min-width: 1180px) 580px, (min-width: 760px) 50vw, 100vw" })).join("\n        ")}
    </div>
  </div>
</section>

<section class="section section-alt" aria-labelledby="topics-title">
  <div class="wrap">
    <div class="section-head"><div><h2 id="topics-title">Explore Creative Categories</h2><p>Pick a medium or a kind of project and start there.</p></div></div>
    <ul class="tile-grid">
${TOPICS.map((t, i) => `      <li><a class="tile tile-${i + 1}" href="${t.url}"><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></a></li>`).join("\n")}
    </ul>
  </div>
</section>

<section class="section" aria-labelledby="latest-title">
  <div class="wrap">
    <div class="section-head"><div><h2 id="latest-title">Latest Articles</h2><p>New tutorials and technique guides from Art &amp; Craft.</p></div><a class="section-link" href="/creative-ideas/">Browse everything</a></div>
    <div class="card-grid">
        ${latest.map((a) => card(a, { expander: true })).join("\n        ")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="newsletter-title">
  <div class="wrap">
    <div class="newsletter">
      <div>
        <h2 id="newsletter-title">The Art &amp; Craft Newsletter</h2>
        <p>We are preparing an occasional email for readers who want new projects without checking the site. When it launches, subscribers will receive:</p>
        <ul>
          <li>New tutorials and technique guides as they are published</li>
          <li>Seasonal project ideas for holidays, gifts and home decor</li>
          <li>Practical tips on choosing and caring for supplies</li>
        </ul>
        <p>Sign-up will always be opt-in: no pre-ticked boxes, a clear explanation of what we send and how often, and an unsubscribe link in every email. Our <a href="/privacy-policy/">Privacy Policy</a> will be updated before we collect any email addresses.</p>
      </div>
      <div class="status-box" role="status">
        <span class="status-label">Not yet available</span>
        <p><strong>Newsletter sign-up is not open yet.</strong> We have not connected an email service, so this page does not collect email addresses.</p>
        <p>In the meantime, every new article appears in our <a href="/creative-ideas/">Creative Ideas</a> archive.</p>
      </div>
    </div>
  </div>
</section>`;
  const ld = [orgNode(), websiteNode(), webPageNode("/", { name: title, description, crumbs: false, extra: { about: { "@id": ORG_ID } } })];
  await emit("/", layout({ url: "/", title, description, body, ld }), { lastmod: maxDate(articles.map((a) => a.updated)) });
}

// ---- Articles
for (const a of articles) {
  const cat = catBySlug[a.category];
  const trail = [{ name: "Home", url: "/" }, { name: cat.name, url: `/${cat.slug}/` }, { name: a.title }];
  const related = a.related.map((s) => artBySlug[s]);
  const body = `
<article>
  <header class="article-head">
    <div class="wrap">
      ${breadcrumbs(trail)}
      <p class="kicker"><a href="/${cat.slug}/">${esc(cat.name)}</a></p>
      <h1>${esc(typo(a.title))}</h1>
      <p class="lede">${esc(typo(a.excerpt))}</p>
      <p class="byline"><span>By <strong>${esc(a.author)}</strong></span><span>Published <time datetime="${a.published}">${fmtDate(a.published)}</time></span>${a.updated !== a.published ? `<span>Updated <time datetime="${a.updated}">${fmtDate(a.updated)}</time></span>` : ""}<span>${a.readingMinutes} min read</span></p>
      <figure class="article-figure">${img(a.image, { eager: true, sizes: "(min-width: 1080px) 1040px, 100vw" })}<figcaption>Photo: ${esc(images[a.image].author)} (CC0)</figcaption></figure>
    </div>
  </header>
  <div class="wrap article-layout">
    <div class="prose">
${a.html}
      <div class="note-box">
        <p><strong>Spotted a problem?</strong> We correct errors promptly. Read our <a href="/editorial-standards/">Editorial Standards</a> or <a href="/contact/">contact us</a> with the details.</p>
        <p>More guides like this: <a href="/${cat.slug}/">${esc(cat.name)}</a>.</p>
      </div>
    </div>
    <aside aria-label="Article contents">
      <nav class="toc" aria-labelledby="toc-title">
        <h2 id="toc-title">In this guide</h2>
        <ol>
${a.toc.map((t) => `          <li><a href="#${t.id}">${esc(typo(t.text))}</a></li>`).join("\n")}
        </ol>
      </nav>
    </aside>
  </div>
</article>
<section class="section related" aria-labelledby="related-title">
  <div class="wrap">
    <div class="section-head"><div><h2 id="related-title">Related Articles</h2></div><a class="section-link" href="/${cat.slug}/">More in ${esc(cat.name)}</a></div>
    <div class="card-grid">
        ${related.map((r) => card(r)).join("\n        ")}
    </div>
  </div>
</section>`;
  const ld = [
    orgNode(), websiteNode(),
    webPageNode(a.url, { name: a.metaTitle, description: a.metaDescription, extra: { primaryImageOfPage: { "@id": abs(a.url) + "#primaryimage" } } }),
    { "@type": "ImageObject", "@id": abs(a.url) + "#primaryimage", url: abs(`/images/${a.image}-1200.webp`), contentUrl: abs(`/images/${a.image}-1200.webp`), width: 1200, height: 800, caption: images[a.image].alt },
    {
      "@type": "BlogPosting", "@id": abs(a.url) + "#article", headline: a.title, description: a.metaDescription,
      image: [abs(`/images/${a.image}-1200.webp`), abs(`/images/${a.image}-og.jpg`)],
      datePublished: a.published, dateModified: a.updated,
      author: { "@id": ORG_ID }, publisher: { "@id": ORG_ID },
      mainEntityOfPage: { "@id": abs(a.url) + "#webpage" }, isPartOf: { "@id": WEBSITE_ID },
      articleSection: cat.name, keywords: [a.primaryKeyword, ...(a.secondaryKeywords || [])].join(", "),
      wordCount: a.words, inLanguage: config.language,
    },
    breadcrumbNode(a.url, trail.map((t, i) => i === trail.length - 1 ? { name: t.name, url: a.url } : t)),
  ];
  await emit(a.url, layout({ url: a.url, title: a.metaTitle, description: a.metaDescription, body, ld, ogType: "article", ogImage: a.image, article: a }), { lastmod: a.updated });
}

// ---- Categories (and the Creative Ideas archive)
for (const c of categories) {
  const url = `/${c.slug}/`;
  const trail = [{ name: "Home", url: "/" }, { name: c.name }];
  const { md } = makeMarked();
  const intro = md.parse(c.body);
  let listing;
  let list;
  if (c.archive) {
    list = articles;
    listing = categories.filter((x) => !x.archive).map((x) => {
      const items = articles.filter((a) => a.category === x.slug);
      if (!items.length) return "";
      return `<section class="archive-group" aria-labelledby="g-${x.slug}">
      <div class="section-head"><div><h2 id="g-${x.slug}">${esc(x.name)}</h2></div><a class="section-link" href="/${x.slug}/">View ${esc(x.name)}</a></div>
      <div class="card-grid">
        ${items.map((a) => card(a, { hLevel: 3 })).join("\n        ")}
      </div>
    </section>`;
    }).join("\n");
  } else {
    list = articlesIn(c.slug);
    if (!list.length) throw new Error(`Category ${c.slug} has no articles`);
    listing = `<section aria-labelledby="list-title">
      <div class="section-head"><div><h2 id="list-title">${esc(c.name)} Guides</h2></div></div>
      <div class="card-grid">
        ${list.map((a) => card(a)).join("\n        ")}
      </div>
    </section>`;
  }
  const body = `
<header class="page-head">
  <div class="wrap">
    ${breadcrumbs(trail)}
    <h1>${esc(c.h1)}</h1>
    <p class="lede">${esc(typo(c.lede))}</p>
  </div>
</header>
<div class="section">
  <div class="wrap">
    <div class="category-intro">
      <div class="prose">
${intro}
      </div>
      <figure>${img(c.image, { sizes: "(min-width: 900px) 340px, 100vw", alt: "" })}</figure>
    </div>
  </div>
</div>
<div class="section section-alt">
  <div class="wrap">
    ${listing}
  </div>
</div>`;
  const ld = [orgNode(), websiteNode(),
    webPageNode(url, { type: "CollectionPage", name: c.metaTitle, description: c.metaDescription, extra: { hasPart: list.map((a) => ({ "@id": abs(a.url) + "#article" })) } }),
    breadcrumbNode(url, [{ name: "Home", url: "/" }, { name: c.name, url }])];
  await emit(url, layout({ url, title: c.metaTitle, description: c.metaDescription, body, ld, ogImage: c.image }), { lastmod: maxDate(list.map((a) => a.updated)) });
}

// ---- Static pages
for (const p of pages) {
  const url = `/${p.slug}/`;
  const trail = [{ name: "Home", url: "/" }, { name: p.navTitle || p.title }];
  const { md } = makeMarked();
  const html = md.parse(replaceTokens(p.body));
  const lede = replaceTokens(p.lede);
  const body = `
<header class="page-head">
  <div class="wrap">
    ${breadcrumbs(trail)}
    <h1>${esc(p.title)}</h1>
    <p class="lede">${lede}</p>
  </div>
</header>
<div class="section">
  <div class="wrap">
    <div class="prose">
${html}
    </div>
  </div>
</div>`;
  const ld = [orgNode(), websiteNode(), webPageNode(url, { type: p.schemaType || "WebPage", name: p.metaTitle, description: p.metaDescription, extra: p.legal ? { dateModified: p.updated || config.launchDate } : {} }), breadcrumbNode(url, [{ name: "Home", url: "/" }, { name: p.navTitle || p.title, url }])];
  await emit(url, layout({ url, title: p.metaTitle, description: p.metaDescription, body, ld }), { lastmod: p.updated || config.launchDate });
}

// ---- Search
{
  const url = "/search/";
  const body = `
<header class="page-head">
  <div class="wrap">
    ${breadcrumbs([{ name: "Home", url: "/" }, { name: "Search" }])}
    <h1>Search Art &amp; Craft</h1>
    <p class="lede">Find tutorials by medium, project or technique. Search runs in your browser; your search terms are not sent to us.</p>
    <form class="search-form" action="/search/" method="get" role="search" data-search-form>
      <label for="q">Search tutorials</label>
      <input id="q" name="q" type="search" maxlength="100" autocomplete="off" spellcheck="false" placeholder="e.g. watercolor, clay, cards">
      <button class="btn btn-primary" type="submit">${ICON_SEARCH} Search</button>
    </form>
  </div>
</header>
<div class="section">
  <div class="wrap">
    <p id="search-status" class="search-status" role="status" aria-live="polite"></p>
    <ul id="search-results" class="search-results"></ul>
    <noscript><p>Search needs JavaScript. You can browse every tutorial on our <a href="/creative-ideas/">Creative Ideas</a> page.</p></noscript>
    <p>Prefer to browse? See all tutorials on the <a href="/creative-ideas/">Creative Ideas</a> page.</p>
  </div>
</div>`;
  const title = "Search Tutorials | Art & Craft";
  const description = "Search Art & Craft tutorials and guides by medium, project or technique, including watercolor, acrylic, paper crafts, clay, drawing and DIY decor.";
  await emit(url, layout({ url, title, description, body, ld: [orgNode(), websiteNode(), webPageNode(url, { type: "SearchResultsPage", name: title, description, crumbs: false })], noindex: true }), { indexable: false });
  const idx = [
    ...articles.map((a) => ({ url: a.url, title: a.title, category: catBySlug[a.category].name, description: a.excerpt, text: a.text })),
    ...categories.map((c) => ({ url: `/${c.slug}/`, title: c.name, category: "Category", description: c.lede, text: stripTags(new Marked().parse(c.body)) })),
  ];
  await writeFile(path.join(OUT, "search-index.json"), JSON.stringify(idx));
}

// ---- 404
{
  const body = `<div class="wrap error-page"><p class="eyebrow">Error 404</p><h1>We couldn’t find that page</h1><p>The page may have moved, or the address may contain a typo. Try our <a href="/">homepage</a>, browse <a href="/creative-ideas/">all tutorials</a>, or <a href="/search/">search the site</a>.</p></div>`;
  await emit("/404.html", layout({ url: "/404.html", title: "Page Not Found | Art & Craft", description: "The page you requested could not be found. Browse Art & Craft tutorials or search the site.", body, ld: [orgNode(), websiteNode()], noindex: true }), { indexable: false });
}

// ---------------------------------------------------------------- sitemap, robots, headers, redirects
const indexable = routes.filter((r) => r.indexable);
await writeFile(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((r) => `  <url><loc>${abs(r.url)}</loc><lastmod>${r.lastmod}</lastmod></url>`).join("\n")}
</urlset>
`);
await writeFile(path.join(OUT, "robots.txt"), PREVIEW
  ? `# Preview build: not for indexing. The production build replaces this file.\nUser-agent: *\nDisallow: /\n`
  : `User-agent: *\nAllow: /\nDisallow: /search/\n\nSitemap: ${abs("/sitemap.xml")}\n`);

const securityHeaders = [
  `Content-Security-Policy: ${CSP}`,
  "X-Content-Type-Options: nosniff",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "X-Frame-Options: DENY",
  "Cross-Origin-Opener-Policy: same-origin",
  ...(PRODUCTION ? ["Strict-Transport-Security: max-age=31536000; includeSubDomains"] : []),
  ...(PREVIEW ? ["X-Robots-Tag: noindex, nofollow"] : []),
];
await writeFile(path.join(OUT, "_headers"), `/*
${securityHeaders.map((h) => "  " + h).join("\n")}

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/images/*
  Cache-Control: public, max-age=2592000

/*.html
  Cache-Control: public, max-age=0, must-revalidate
`);
const REDIRECTS = [
  ["/home", "/"], ["/index", "/"],
  ["/about-us", "/about/"], ["/about-us/", "/about/"],
  ["/contact-us", "/contact/"], ["/contact-us/", "/contact/"],
  ["/privacy", "/privacy-policy/"], ["/privacy/", "/privacy-policy/"],
  ["/terms", "/terms-and-conditions/"], ["/terms/", "/terms-and-conditions/"],
  ["/cookies", "/cookie-policy/"], ["/cookies/", "/cookie-policy/"],
  ["/category/*", "/:splat"],
];
await writeFile(path.join(OUT, "_redirects"), `# Permanent redirects (Netlify / Cloudflare Pages format). Keep old URLs here when slugs change.\n${REDIRECTS.map(([f, t]) => `${f} ${t} 301`).join("\n")}\n`);
// AWS Amplify: headers file (read from the repo root at deploy time) and console redirect rules.
{
  const ampHeaders = securityHeaders.filter((h) => !h.startsWith("X-Robots-Tag") && !h.startsWith("Strict-Transport"))
    .concat(["Strict-Transport-Security: max-age=31536000; includeSubDomains"]);
  const kv = (h) => { const i = h.indexOf(":"); return [h.slice(0, i), h.slice(i + 1).trim()]; };
  const block = (pattern, hs) => `  - pattern: '${pattern}'\n    headers:\n` + hs.map((h) => { const [k, v] = kv(h); return `      - key: '${k}'\n        value: "${v.replace(/"/g, '\\"')}"`; }).join("\n");
  const yml = `# Generated by src/build.mjs. Do not edit by hand; run npm run build and commit.\n# AWS Amplify applies these headers at deploy time.\ncustomHeaders:\n` + [
    block("**/*", ampHeaders),
    block("assets/**/*", ["Cache-Control: public, max-age=31536000, immutable"]),
    block("fonts/**/*", ["Cache-Control: public, max-age=31536000, immutable"]),
    block("images/**/*", ["Cache-Control: public, max-age=2592000"]),
  ].join("\n") + "\n";
  await writeFile(path.join(ROOT, "customHttp.yml"), yml);
  const rules = [
    ...REDIRECTS.filter(([f]) => !f.includes("*")).map(([source, target]) => ({ source, target, status: "301" })),
    { source: "/category/<slug>/", target: "/<slug>/", status: "301" },
    { source: "/<*>", target: "/404.html", status: "404-200" },
  ];
  await writeFile(path.join(ROOT, "amplify-redirects.json"), JSON.stringify(rules, null, 2) + "\n");
}
await writeFile(path.join(OUT, "security-headers.json"), JSON.stringify({ csp: CSP, headers: securityHeaders }, null, 2));

// ---------------------------------------------------------------- summary
const sizeOf = async (f) => (await stat(path.join(OUT, f))).size;
console.log(`Built ${routes.length} pages (${indexable.length} in sitemap) → ${path.relative(ROOT, OUT)}/ [${PRODUCTION ? "production" : "preview"}]`);
console.log(`  css ${(await sizeOf("assets/" + cssName) / 1024).toFixed(1)} KB, js ${(await sizeOf("assets/" + jsName) / 1024).toFixed(1)} KB`);
if (PREVIEW && problems.length) console.log("  Preview only. Items blocking a production build:\n" + problems.map((p) => "   - " + p).join("\n"));
