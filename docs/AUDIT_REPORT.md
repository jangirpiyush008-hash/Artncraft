# Pre-Launch Audit: Technical SEO, Accessibility & Performance

Produced by `npm run audit` (`tests/audit.mjs`); raw results in `reports/audit-results.json`. **Result of the last run: 32/32 checks passed.**
All browser checks used Playwright + Chromium against a local server that applies the production security headers. Google Tag Manager requests were stubbed in tests (the sandbox blocks googletagmanager.com); real tag behaviour must be verified in GTM Preview on the live domain.

## Technical SEO
| Check | Result |
|---|---|
| 31 pages built; 29 indexable pages in `sitemap.xml` with `lastmod` from content dates (search and 404 excluded, noindex) | Pass |
| Unique `<title>` (30–65 chars) and meta description (120–165 chars) on every indexable page | Pass |
| Exactly one H1 per page; heading levels never skip | Pass |
| Absolute self-referencing canonical on every page; lowercase hyphenated URLs; consistent trailing slash | Pass |
| All internal links and in-page anchors resolve; descriptive link text; no external links | Pass |
| Each article links to its category and 2–5 related articles; Related Articles block on each article | Pass |
| JSON-LD: Organization, WebSite, WebPage/CollectionPage/AboutPage/ContactPage, BlogPosting (headline, image, dates, author, publisher), BreadcrumbList; no Person, ratings, reviews or FAQ schema | Pass |
| Open Graph + Twitter card tags with 1200×630 images | Implemented |
| `robots.txt`: production allows crawling (CSS/JS/images not blocked) and lists the sitemap; preview blocks all | Pass |
| 301 redirect rules for common aliases (`/about-us`, `/privacy`, `/category/*`…) | Implemented (`_redirects`, `amplify-redirects.json`) |
| 12 articles 800–1,050 words, required sections, no statistics/external URLs, no repeated 8-word passages across articles | Pass |
| Production build blocked until domain, email and address confirmed | Pass |

## Accessibility (WCAG 2.2 AA target)
| Check | Result |
|---|---|
| axe-core (wcag2a/aa, wcag21a/aa, wcag22aa, best-practice) on all 31 pages at 1366 px and 390 px, plus homepage with an accordion open: 0 violations | Pass |
| Accordion: native `<details>` (works without JS), Enter/Space, one open at a time, Escape closes and returns focus, second click collapses, "Read Full Article" to the permanent URL, panel text present in the HTML | Pass |
| Mobile menu: `aria-expanded`, Escape closes, fully usable without JS; no horizontal scroll at 320 px | Pass |
| Skip link, visible focus styles, landmarks, `lang="en-US"`, colour tokens checked for ≥4.5:1 text contrast, `prefers-reduced-motion` respected | Implemented |
| Consent banner: non-modal, equal-weight Accept/Reject, reachable by keyboard, reopenable from footer | Pass |

Automated testing cannot prove full WCAG conformance; a manual screen-reader pass (VoiceOver/NVDA) is recommended before launch.

## Performance (lab, not field data)
Throttled mobile profile (390 px, 4× CPU slowdown, ~1.6 Mbps, 150 ms latency) against a local server:

| Page | LCP | CLS | Tap response | Transfer |
|---|---|---|---|---|
| `/` | 1,044 ms | 0 | 27 ms | 208 KB |
| `/watercolor-painting-for-beginners/` | 912 ms | 0 | 20 ms | 151 KB |
| `/painting/` | 1,072 ms | 0.013 | 24 ms | 145 KB |
| `/about/` | 840 ms | 0.029 | 28 ms | 133 KB |

Targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. These are lab measurements on a local server without the GTM container loading; real-world (field) Core Web Vitals have **not** been measured and will only be available in Search Console/PageSpeed Insights after launch traffic.
Techniques: WebP with `srcset`/`sizes`, explicit dimensions, lazy loading except the LCP image (`fetchpriority="high"`), self-hosted variable fonts with `font-display: swap` and preload, 19 KB CSS, 6 KB deferred JS, fingerprinted assets with immutable caching.

## Security
Strict CSP (no `unsafe-inline`; three hashed inline scripts; only self + Google Tag Manager/Analytics origins), HSTS, nosniff, Referrer-Policy, Permissions-Policy, frame denial, no forms that collect personal data, search output HTML-escaped (tested with an injection string), no API keys in the repository, `npm audit`: 0 vulnerabilities.
