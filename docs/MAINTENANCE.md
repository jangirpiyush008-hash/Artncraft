# Maintenance

## Add an article
1. Create `content/articles/<slug>.md` following `content/ARTICLE_SPEC.md` (JSON front matter + Markdown body, H2/H3 only).
2. Add the slug to `ORDER` in `src/build.mjs` (position controls homepage order; the first four are Featured).
3. Save a photo as `src/photos/<slug>.jpg` and register it in `src/photos.mjs` (or set `"image"` to an existing one), then `npm run images`.
4. `npm run build && npm run audit`. Fix anything that fails, commit, push. Amplify redeploys automatically.

## Update an article
Edit the Markdown and set `"updated": "YYYY-MM-DD"` in its front matter. The date flows into the byline, JSON-LD `dateModified` and sitemap `lastmod`. Record significant corrections at the end of the article.

## Change a URL
Never just rename a slug. Add the old URL to `REDIRECTS` in `src/build.mjs`, rebuild, and paste the regenerated `amplify-redirects.json` into the Amplify console.

## Using photographs
Use only images whose licence permits commercial use (e.g. Unsplash, Pexels, Wikimedia Commons with a compatible licence). Download and store locally, run `npm run images`, write real alt text in `src/photos.mjs`, avoid visible brands and recognizable faces, and add a row to `docs/IMAGE_ATTRIBUTION.md` (source URL, author, licence, date, attribution required?). Never hotlink.

## Analytics, ads, newsletter
- Before adding tags in GTM, update the Privacy and Cookie policies.
- Do not add AdSense/ad code until the account is approved; label ads "Advertisement", keep them visually separate, and update the Advertising Disclosure first.
- Newsletter: connect a provider with double opt-in, set `newsletter.enabled` and `formAction`, add an unticked consent checkbox, and update the Privacy Policy before enabling.

## Regular checks
- Monthly: `npm audit`, `npm run audit`, Search Console coverage and Core Web Vitals reports.
- Yearly: review legal pages and update their "Last updated" date (`launchDate` or page `updated`).
