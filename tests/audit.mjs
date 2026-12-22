// Art & Craft pre-launch audit. Usage: npm run audit
// 1. Builds the preview site and a production-shaped copy (scratch dir) for SEO checks.
// 2. Static checks on every HTML page (metadata, headings, links, images, schema).
// 3. Browser checks with Playwright: console/CSP errors, axe-core (WCAG 2.2 A/AA rules),
//    keyboard accordion, mobile menu, search, and lab CLS/LCP on a throttled mobile profile.
// Results: reports/audit-results.json and a summary on stdout. Exit code 1 on any failure.
import { execFileSync, spawnSync } from "node:child_process";
import { readFile, readdir, writeFile, mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROD_DIR = path.join(os.tmpdir(), "art-and-craft-prodcheck");
const results = { generated: new Date().toISOString(), checks: [], failures: [], warnings: [], metrics: {} };
const pass = (name, detail = "") => results.checks.push({ name, ok: true, detail });
const fail = (name, detail) => { results.checks.push({ name, ok: false, detail }); results.failures.push(`${name}: ${detail}`); };
const warn = (msg) => results.warnings.push(msg);
const check = (name, problems) => (problems.length ? fail(name, problems.slice(0, 25).join(" | ") + (problems.length > 25 ? ` (+${problems.length - 25} more)` : "")) : pass(name));

// ------------------------------------------------------------------ builds
execFileSync("node", ["src/build.mjs"], { cwd: ROOT, stdio: "inherit" });
const gate = spawnSync("node", ["src/build.mjs", "--production", "--out", path.join(os.tmpdir(), "ac-gate")], { cwd: ROOT, encoding: "utf8" });
gate.status === 1 && /Production build blocked/.test(gate.stderr) ? pass("Production build refuses unconfirmed publisher details") : fail("Production gate", `exit ${gate.status}`);
execFileSync("node", ["src/build.mjs", "--production", "--unsafe-skip-confirmation-for-tests", "--out", PROD_DIR], { cwd: ROOT, env: { ...process.env, SITE_URL: "https://www.artandcraft-audit.test" }, stdio: "ignore" });

// ------------------------------------------------------------------ static checks
async function htmlFiles(dir, base = dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p, base)));
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}
const urlOf = (file, dir) => { const r = "/" + path.relative(dir, file).replace(/\\/g, "/"); return r === "/404.html" ? r : r.replace(/index\.html$/, ""); };
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];
const textOf = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

async function staticAudit(dir, mode) {
  const files = await htmlFiles(dir);
  const pages = await Promise.all(files.map(async (f) => ({ url: urlOf(f, dir), html: await readFile(f, "utf8") })));
  const known = new Set(pages.map((p) => p.url));
  const assets = new Set();
  const walk = async (d) => { for (const e of await readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) await walk(p); else assets.add("/" + path.relative(dir, p).replace(/\\/g, "/")); } };
  await walk(dir);
  const site = mode === "production" ? "https://www.artandcraft-audit.test" : "https://example.com";
  const P = { titles: new Map(), descs: new Map(), h1: [], headings: [], links: [], images: [], canonical: [], schema: [], meta: [], csp: [], content: [], anchors: [] };

  for (const { url, html } of pages) {
    const isUtility = url === "/404.html" || url === "/search/";
    const title = textOf((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const desc = attr(html.match(/<meta name="description"[^>]*>/)?.[0] || "", "content") || "";
    if (!title) P.meta.push(`${url}: no title`);
    if (!desc) P.meta.push(`${url}: no meta description`);
    if (!isUtility) {
      if (P.titles.has(title)) P.meta.push(`${url}: duplicate title with ${P.titles.get(title)}`); else P.titles.set(title, url);
      if (P.descs.has(desc)) P.meta.push(`${url}: duplicate description with ${P.descs.get(desc)}`); else P.descs.set(desc, url);
      if (title.length < 30 || title.length > 65) P.meta.push(`${url}: title length ${title.length}`);
      if (desc.replace(/&amp;/g, "&").length < 120 || desc.replace(/&amp;/g, "&").length > 165) P.meta.push(`${url}: description length ${desc.length}`);
    }
    // one H1
    const h1s = html.match(/<h1[\s>]/g) || [];
    if (h1s.length !== 1) P.h1.push(`${url}: ${h1s.length} H1`);
    // heading order inside <main>
    const main = html.split('<main id="main">')[1]?.split("</main>")[0] || "";
    let prev = 0;
    for (const m of main.matchAll(/<h([1-6])[\s>]/g)) {
      const lvl = Number(m[1]);
      if (prev && lvl > prev + 1) { P.headings.push(`${url}: h${prev} → h${lvl}`); break; }
      prev = lvl;
    }
    // canonical
    const canon = attr(html.match(/<link rel="canonical"[^>]*>/)?.[0] || "", "href");
    if (!isUtility && canon !== site + url) P.canonical.push(`${url}: canonical ${canon}`);
    // robots meta
    const robots = attr(html.match(/<meta name="robots"[^>]*>/)?.[0] || "", "content");
    if (mode === "production" && !isUtility && robots) P.meta.push(`${url}: unexpected robots ${robots}`);
    if (mode === "production" && isUtility && !/noindex/.test(robots || "")) P.meta.push(`${url}: utility page should be noindex`);
    if (mode === "preview" && !/noindex/.test(robots || "")) P.meta.push(`${url}: preview page is indexable`);
    // links
    for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const href = m[1];
      if (/^(mailto:|https?:)/.test(href)) { if (/^https?:/.test(href)) P.links.push(`${url}: external link ${href}`); continue; }
      if (href.startsWith("#")) { if (!html.includes(`id="${href.slice(1)}"`)) P.anchors.push(`${url}: missing anchor ${href}`); continue; }
      const [p, frag] = href.split("#");
      const clean = p.split("?")[0];
      if (!known.has(clean) && !assets.has(clean)) P.links.push(`${url}: broken ${href}`);
      else if (frag) { const target = pages.find((x) => x.url === clean); if (target && !target.html.includes(`id="${frag}"`)) P.anchors.push(`${url}: missing ${href}`); }
      if (!clean.endsWith("/") && !assets.has(clean)) P.links.push(`${url}: no trailing slash ${href}`);
      const label = textOf(m[2]) || attr(m[0], "aria-label");
      if (!label && !/aria-hidden="true"/.test(m[0])) P.links.push(`${url}: link without text ${href}`);
      if (/^(click here|here|read more)$/i.test(label || "")) P.links.push(`${url}: vague link text "${label}"`);
    }
    // images
    for (const m of html.matchAll(/<img\s[^>]*>/g)) {
      const t = m[0];
      if (!/\salt="/.test(t)) P.images.push(`${url}: img without alt`);
      if (!attr(t, "width") || !attr(t, "height")) P.images.push(`${url}: img without dimensions`);
      if (!/\.webp/.test(attr(t, "src") || "")) P.images.push(`${url}: non-WebP image`);
      if (!attr(t, "srcset")) P.images.push(`${url}: img without srcset`);
      for (const s of (attr(t, "srcset") || "").split(",").map((x) => x.trim().split(" ")[0])) if (s && !assets.has(s)) P.images.push(`${url}: missing ${s}`);
    }
    const eager = (main.match(/<img\s[^>]*>/g) || []).filter((t) => !/loading="lazy"/.test(t));
    if (eager.length > 1) P.images.push(`${url}: ${eager.length} eager images`);
    // schema
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        const data = JSON.parse(m[1]);
        const types = data["@graph"].map((n) => n["@type"]);
        if (!types.includes("Organization") || !types.includes("WebSite")) P.schema.push(`${url}: missing Organization/WebSite`);
        if (/AggregateRating|Review"|FAQPage|"Person"/.test(m[1])) P.schema.push(`${url}: disallowed schema type`);
        const art = data["@graph"].find((n) => n["@type"] === "BlogPosting");
        if (art) for (const k of ["headline", "image", "datePublished", "dateModified", "author", "publisher", "description"]) if (!art[k]) P.schema.push(`${url}: BlogPosting.${k} missing`);
        if (url !== "/" && url !== "/search/" && url !== "/404.html" && !types.includes("BreadcrumbList")) P.schema.push(`${url}: no BreadcrumbList`);
      } catch (e) { P.schema.push(`${url}: invalid JSON-LD ${e.message}`); }
    }
    // CSP compatibility: no inline style attributes / event handlers / non-hashed inline scripts
    if (/\sstyle="/.test(html)) P.csp.push(`${url}: inline style attribute`);
    if (/\son[a-z]+="/.test(html)) P.csp.push(`${url}: inline event handler`);
    const inlineScripts = [...html.matchAll(/<script(?![^>]*src=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)];
    if (inlineScripts.length !== 3) P.csp.push(`${url}: ${inlineScripts.length} inline scripts`);
    // content red flags
    if (/lorem ipsum|\bTODO\b|\bTBD\b|\[placeholder\]|\bundefined\b|\bNaN\b|\{\{|\}\}/.test(textOf(main))) P.content.push(`${url}: placeholder text`);
    if (/<(ins|iframe)[\s>]|adsbygoogle|googlesyndication/i.test(html)) P.content.push(`${url}: ad code present`);
    // Owner-supplied GTM: exactly once, in <head>, after Consent Mode defaults (denied).
    const head = html.split("</head>")[0];
    const gtm = (html.match(/googletagmanager\.com\/gtm\.js\?id=GTM-W2GFC797/g) || []).length;
    if (gtm !== 1 || !head.includes("gtm.js?id=GTM-W2GFC797")) P.content.push(`${url}: GTM tag count ${gtm} / not in head`);
    const iConsent = head.indexOf('gtag("consent","default"'), iGtm = head.indexOf("gtm.js?id=");
    if (iConsent < 0 || iConsent > iGtm || !/analytics_storage:"denied"/.test(head)) P.content.push(`${url}: consent defaults missing or after GTM`);
    if (/<form[\s\S]*?type="email"/i.test(html)) P.content.push(`${url}: email collection form present`);
  }
  const label = mode === "production" ? "[production markup] " : "[preview] ";
  check(label + "Unique, sized titles and meta descriptions; robots meta correct", P.meta);
  check(label + "Exactly one H1 per page", P.h1);
  check(label + "Heading levels never skip", P.headings);
  check(label + "Absolute self-referencing canonicals", P.canonical);
  check(label + "Internal links resolve, use trailing slashes and descriptive text", P.links);
  check(label + "In-page anchors resolve", P.anchors);
  check(label + "Images: alt, width/height, WebP, srcset, one eager image max", P.images);
  check(label + "JSON-LD valid with Organization, WebSite, BreadcrumbList, complete BlogPosting", P.schema);
  check(label + "Markup is compatible with strict CSP (no inline styles/handlers)", P.csp);
  check(label + "No placeholder text, ad code or email forms; GTM once in <head> after denied consent defaults", P.content);
  return { pages, assets };
}

const preview = await staticAudit(path.join(ROOT, "dist"), "preview");
const prod = await staticAudit(PROD_DIR, "production");

// sitemap and robots (production-shaped)
{
  const sm = await readFile(path.join(PROD_DIR, "sitemap.xml"), "utf8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1].replace("https://www.artandcraft-audit.test", ""), m[2]]);
  const expected = prod.pages.map((p) => p.url).filter((u) => u !== "/404.html" && u !== "/search/");
  const probs = [];
  for (const u of expected) if (!locs.find((l) => l[0] === u)) probs.push(`missing ${u}`);
  for (const [u, d] of locs) { if (!expected.includes(u)) probs.push(`unexpected ${u}`); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) probs.push(`bad lastmod ${u}`); }
  check(`sitemap.xml lists all ${expected.length} indexable pages with lastmod`, probs);
  const rb = await readFile(path.join(PROD_DIR, "robots.txt"), "utf8");
  check("robots.txt (production) allows crawling and references the sitemap", [/Disallow: \/\s*$/m.test(rb) && !/Disallow: \/search/.test(rb) ? "blocks all" : "", /Sitemap: https:\/\/www\.artandcraft-audit\.test\/sitemap\.xml/.test(rb) ? "" : "no sitemap line", /Disallow: \/(assets|fonts|images)/.test(rb) ? "blocks CSS/JS/images" : ""].filter(Boolean));
  const rbp = await readFile(path.join(ROOT, "dist/robots.txt"), "utf8");
  check("robots.txt (preview) blocks crawling", /Disallow: \/\s*$/m.test(rbp) ? [] : ["preview robots allows crawling"]);
}

// article content checks
{
  const probs = [];
  const files = (await readdir(path.join(ROOT, "content/articles"))).filter((f) => f.endsWith(".md"));
  const bodies = [];
  for (const f of files) {
    const raw = await readFile(path.join(ROOT, "content/articles", f), "utf8");
    const [, fm, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const j = JSON.parse(fm);
    const words = body.replace(/\]\([^)]*\)/g, "]").replace(/[#*>\-[\]]/g, " ").split(/\s+/).filter(Boolean).length;
    if (words < 800 || words > 1050) probs.push(`${j.slug}: ${words} words`);
    const internal = [...body.matchAll(/\]\((\/[a-z0-9-]+\/)(#[^)]+)?\)/g)].map((m) => m[1]);
    if (!internal.includes(`/${j.category}/`)) probs.push(`${j.slug}: no link to its category`);
    const toArticles = new Set(internal.filter((u) => files.includes(u.slice(1, -1) + ".md")));
    if (toArticles.size < 2 || toArticles.size > 5) probs.push(`${j.slug}: links to ${toArticles.size} articles`);
    if (/\d+(\.\d+)?\s?%|according to (a|recent) (study|survey)|studies show/i.test(body)) probs.push(`${j.slug}: statistic-like claim`);
    if (/https?:\/\//.test(body)) probs.push(`${j.slug}: external URL`);
    for (const sec of [/##.*(need|supplies|materials|kit|tools)/i, /##.*mistake/i, /##.*(final|conclusion|wrap|keep)/i]) if (!sec.test(body)) probs.push(`${j.slug}: missing section ${sec}`);
    bodies.push([j.slug, new Set(body.toLowerCase().match(/\b[a-z]+(?:\s+[a-z]+){7}\b/g) || [])]);
  }
  // repetition: shared 8-word sequences between articles
  for (let i = 0; i < bodies.length; i++) for (let k = i + 1; k < bodies.length; k++) {
    let shared = 0; for (const s of bodies[i][1]) if (bodies[k][1].has(s)) shared++;
    if (shared > 2) probs.push(`${bodies[i][0]} & ${bodies[k][0]} share ${shared} 8-word phrases`);
  }
  check("12 articles: length, category + related links, required sections, no stats/external URLs, no repetition", files.length === 12 ? probs : [`${files.length} articles`, ...probs]);
}

// ------------------------------------------------------------------ browser checks
const { chromium } = require("playwright");
const { start } = await import(path.join(ROOT, "src/serve.mjs"));
const PORT = 4300 + Math.floor(Math.random() * 300);
const server = await start(PORT);
const BASE = `http://localhost:${PORT}`;
const browser = await chromium.launch();
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
// googletagmanager.com is stubbed so tests are deterministic and offline; the real
// container's behaviour must be checked in GTM Preview mode on the live site.
const origNewContext = browser.newContext.bind(browser);
browser.newContext = async (opts) => { const c = await origNewContext(opts); await c.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "/* gtm stub */" })); return c; };
const urls = preview.pages.map((p) => p.url).filter((u) => u !== "/404.html");
urls.push("/does-not-exist/");

try {
  // Console errors / CSP violations / HTTP errors on every page (strict CSP applied by server).
  {
    const ctx = await browser.newContext();
    const probs = [];
    for (const u of urls) {
      const page = await ctx.newPage();
      page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !(u === "/does-not-exist/" && /404/.test(m.text()))) probs.push(`${u}: ${m.text()}`); });
      page.on("pageerror", (e) => probs.push(`${u}: ${e.message}`));
      page.on("response", (r) => { if (r.status() >= 400 && !(u === "/does-not-exist/" && r.url().endsWith(u))) probs.push(`${u}: ${r.status()} ${r.url()}`); });
      await page.goto(BASE + u, { waitUntil: "networkidle" });
      await page.close();
    }
    check(`No console errors, CSP violations or failed requests (${urls.length} pages)`, probs);
    await ctx.close();
  }

  // axe-core accessibility scan at desktop and mobile widths.
  {
    const probs = [];
    let scanned = 0;
    for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: vp, bypassCSP: true });
      for (const u of urls) {
        const page = await ctx.newPage();
        await page.goto(BASE + u, { waitUntil: "networkidle" });
        await page.addScriptTag({ content: axeSource });
        const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } }));
        for (const v of r.violations) probs.push(`${vp.width}px ${u}: ${v.id} (${v.impact}) x${v.nodes.length} — ${v.nodes[0]?.target?.join(" ")}`);
        scanned++;
        await page.close();
      }
      // Open-accordion state on the homepage
      const page = await ctx.newPage();
      await page.goto(BASE + "/", { waitUntil: "networkidle" });
      await page.click("details.expander summary");
      await page.waitForTimeout(400); // let the .2s button colour transition finish; mid-fade colours are not a real state
      await page.addScriptTag({ content: axeSource });
      const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } }));
      for (const v of r.violations) probs.push(`${vp.width}px / (accordion open): ${v.id} x${v.nodes.length}`);
      await page.close();
      await ctx.close();
    }
    check(`axe-core: no WCAG 2.0/2.1/2.2 A/AA or best-practice violations (${scanned} page scans)`, probs);
  }

  // Keyboard: accordion opens with Enter, only one open, Escape closes; content is in the DOM pre-JS.
  {
    const probs = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const n = await page.locator("details.expander").count();
    if (n !== 12) probs.push(`${n} expanders (expected 12)`);
    const s = page.locator("details.expander summary");
    await s.nth(0).focus(); await page.keyboard.press("Enter");
    if (!(await page.locator("details.expander").nth(0).evaluate((d) => d.open))) probs.push("Enter did not open first panel");
    await s.nth(1).focus(); await page.keyboard.press("Space");
    const open = await page.locator("details.expander[open]").count();
    if (open !== 1) probs.push(`${open} panels open after opening second (expected 1)`);
    await page.keyboard.press("Tab"); await page.keyboard.press("Escape");
    if (await page.locator("details.expander[open]").count()) probs.push("Escape did not close panel");
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    if (focused !== "SUMMARY") probs.push(`focus after Escape on ${focused}`);
    await s.nth(2).click();
    if (!(await page.locator("details.expander").nth(2).evaluate((d) => d.open))) probs.push("click did not open");
    await s.nth(2).click();
    if (await page.locator("details.expander[open]").count()) probs.push("second click did not collapse");
    // Read Full Article link goes to the permanent URL
    await s.nth(0).click();
    const href = await page.locator("details.expander").nth(0).locator("a.btn-primary").getAttribute("href");
    if (href !== "/watercolor-painting-for-beginners/") probs.push(`Read Full Article href ${href}`);
    // Crawlable without JS: panel text present in raw HTML
    const raw = preview.pages.find((p) => p.url === "/").html;
    if (!raw.includes("Watercolor has a reputation")) probs.push("panel text missing from raw HTML");
    check("Homepage accordion: keyboard, one-at-a-time, Escape, collapse, crawlable content", probs);
    await ctx.close();
  }

  // Mobile menu and focus visibility
  {
    const probs = [];
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    if (await page.locator("#site-nav").isVisible()) probs.push("nav visible before toggle");
    await page.locator(".nav-toggle").focus(); await page.keyboard.press("Enter");
    if (!(await page.locator("#site-nav").isVisible())) probs.push("nav hidden after toggle");
    if ((await page.locator(".nav-toggle").getAttribute("aria-expanded")) !== "true") probs.push("aria-expanded not true");
    await page.keyboard.press("Escape");
    if (await page.locator("#site-nav").isVisible()) probs.push("Escape did not close menu");
    const noJs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    const p2 = await noJs.newPage();
    await p2.goto(BASE + "/", { waitUntil: "networkidle" });
    if (!(await p2.locator("#site-nav").isVisible())) probs.push("nav not reachable without JS");
    if (await p2.locator(".nav-toggle").isVisible()) probs.push("useless toggle shown without JS");
    await p2.click("details.expander summary");
    if (!(await p2.locator("details.expander[open]").count())) probs.push("accordion not working without JS");
    await noJs.close();
    // Horizontal overflow at 320px on every page
    const narrow = await browser.newContext({ viewport: { width: 320, height: 700 } });
    const p3 = await narrow.newPage();
    for (const u of urls) {
      await p3.goto(BASE + u, { waitUntil: "load" });
      const over = await p3.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) probs.push(`${u}: ${over}px horizontal overflow at 320px`);
    }
    await narrow.close();
    check("Mobile menu (toggle, Escape, works without JS) and no horizontal scroll at 320px", probs);
    await ctx.close();
  }

  // Consent: banner shown, nothing stored before a choice, Reject persists, settings reopen, Accept updates consent.
  {
    const probs = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    if (!(await page.locator("#consent").isVisible())) probs.push("banner not shown on first visit");
    const dl = await page.evaluate(() => JSON.stringify(Array.from(window.dataLayer || [], (x) => Array.from(x))));
    if (!/"consent","default".*"analytics_storage":"denied"/.test(dl)) probs.push("no denied consent default in dataLayer");
    if (!/"js"/.test(dl)) probs.push("owner gtag('js') call missing");
    if ((await ctx.cookies()).length) probs.push("cookies set before consent");
    await page.click('[data-consent="denied"]');
    if (await page.locator("#consent").isVisible()) probs.push("banner still visible after Reject");
    await page.reload({ waitUntil: "networkidle" });
    if (await page.locator("#consent").isVisible()) probs.push("Reject not remembered");
    await page.click("[data-cookie-settings]");
    if (!(await page.locator("#consent").isVisible())) probs.push("Cookie settings did not reopen banner");
    await page.click('[data-consent="granted"]');
    const dl2 = await page.evaluate(() => JSON.stringify(Array.from(window.dataLayer || [], (x) => Array.from(x))));
    if (!/"consent","update",\{"analytics_storage":"granted"\}/.test(dl2)) probs.push("Accept did not send consent update");
    await page.reload({ waitUntil: "networkidle" });
    const dl3 = await page.evaluate(() => JSON.stringify(Array.from(window.dataLayer || [], (x) => Array.from(x))));
    if (!/"consent","update",\{"analytics_storage":"granted"\}/.test(dl3)) probs.push("stored consent not re-applied on next page");
    check("Consent banner: denied by default, no storage before choice, Reject/Accept persist, settings reopen", probs);
    await ctx.close();
  }

  // Search
  {
    const probs = [];
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/search/?q=clay", { waitUntil: "networkidle" });
    const n = await page.locator("#search-results li").count();
    if (n < 1) probs.push("no results for clay");
    const first = await page.locator("#search-results li a").first().getAttribute("href");
    if (!/pottery/.test(first || "")) probs.push(`top result for clay: ${first}`);
    await page.fill("#q", "<img src=x onerror=alert(1)>");
    await page.press("#q", "Enter");
    if (await page.locator("#search-results img").count()) probs.push("search output not escaped");
    await page.fill("#q", "zzzqqq"); await page.press("#q", "Enter");
    if (!/No results/.test(await page.locator("#search-status").innerText())) probs.push("no empty-state message");
    check("Search: relevant results, escaped output, empty state", probs);
    await ctx.close();
  }

  // Lab performance: CLS and LCP with a throttled mid-range mobile profile (local server; not field data).
  {
    const probs = [];
    const metrics = {};
    for (const u of ["/", "/watercolor-painting-for-beginners/", "/painting/", "/about/"]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript(() => {
        window.__cls = 0; window.__lcp = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      await page.goto(BASE + u, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const m = await page.evaluate(() => ({ cls: window.__cls, lcp: window.__lcp, bytes: performance.getEntriesByType("resource").reduce((s, r) => s + (r.transferSize || 0), 0) + (performance.getEntriesByType("navigation")[0]?.transferSize || 0) }));
      // INP proxy: time to handle a tap on an interactive control
      const t = await page.evaluate(() => new Promise((res) => {
        const el = document.querySelector("details.expander summary") || document.querySelector(".nav-toggle");
        const t0 = performance.now(); el.click(); requestAnimationFrame(() => requestAnimationFrame(() => res(performance.now() - t0)));
      }));
      metrics[u] = { lcp_ms: Math.round(m.lcp), cls: Number(m.cls.toFixed(4)), interaction_ms: Math.round(t), transfer_kb: Math.round(m.bytes / 1024) };
      if (m.cls > 0.1) probs.push(`${u}: CLS ${m.cls.toFixed(3)}`);
      if (m.lcp > 2500) probs.push(`${u}: LCP ${Math.round(m.lcp)}ms`);
      if (t > 200) probs.push(`${u}: interaction ${Math.round(t)}ms`);
      await ctx.close();
    }
    results.metrics.lab = metrics;
    check("Lab Core Web Vitals proxies within targets (throttled mobile, local server)", probs);
  }
} finally {
  await browser.close();
  server.close();
  await rm(PROD_DIR, { recursive: true, force: true });
}

// ------------------------------------------------------------------ report
await mkdir(path.join(ROOT, "reports"), { recursive: true });
await writeFile(path.join(ROOT, "reports/audit-results.json"), JSON.stringify(results, null, 2));
for (const c of results.checks) console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.name}${c.ok ? "" : "\n      " + c.detail}`);
if (results.metrics.lab) console.log("\nLab metrics (throttled mobile, local):\n" + Object.entries(results.metrics.lab).map(([u, m]) => `  ${u.padEnd(38)} LCP ${m.lcp_ms} ms  CLS ${m.cls}  tap ${m.interaction_ms} ms  ${m.transfer_kb} KB`).join("\n"));
for (const w of results.warnings) console.log("WARN  " + w);
console.log(`\n${results.checks.filter((c) => c.ok).length}/${results.checks.length} checks passed`);
process.exit(results.failures.length ? 1 : 0);
