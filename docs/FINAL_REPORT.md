# Final Report: Art & Craft Website

## Completed
- **Site:** 31 static pages in plain HTML/CSS/JS, built by `src/build.mjs` from Markdown/JSON content:
  - Home
  - 12 articles
  - 8 category pages
  - the Creative Ideas archive
  - About and Contact
  - Editorial Standards
  - Privacy Policy, Terms and Conditions, Cookie Policy
  - Advertising Disclosure
  - Search
  - a 404 page
- **Homepage:**
  - header navigation, including a mobile menu
  - hero with the required H1, supporting text and an "Explore Creative Ideas" button
  - 4 featured articles and 8 latest articles, each opening as an accessible accordion that links to its permanent URL
  - 9 topic tiles
  - an honest newsletter section that states sign-up is not yet available and collects no data
  - footer with all the trust and legal links
- **Articles:**
  - one H1 each, breadcrumbs, a byline and dates
  - a hero illustration and a table of contents
  - related articles and a corrections note
  - BlogPosting and BreadcrumbList structured data
- **Configuration:** all publisher details are set in `site.config.mjs`. The production build refuses to run until the domain, email and address are confirmed.
- **Analytics:** Google Tag Manager container `GTM-W2GFC797` is in the `<head>` of every page as you requested.
  - It runs with Google Consent Mode defaults set to denied, plus an Accept/Reject banner.
  - The Privacy and Cookie policies were updated to match.
- **Hosting:** AWS Amplify build spec (`amplify.yml`), security headers (`customHttp.yml`) and redirect rules (`amplify-redirects.json`).
- **Documentation:**
  - Deployment and Search Console steps
  - Maintenance instructions
  - Keyword map, labelled as hypotheses
  - Image attribution register
  - Audit report and Ads readiness checklist

## Test results
`npm run audit`: **32 of 32 checks passed.** Details are in `docs/AUDIT_REPORT.md`.
- SEO: metadata, canonicals, headings, links, structured data, sitemap and robots.txt.
- Accessibility: axe-core reported 0 violations across 62 page scans.
- Behaviour: keyboard accordion, mobile menu, consent flow and search.
- Performance: lab CLS and LCP were within target. These are lab measurements, not field data.
- Errors: no console errors and no CSP violations.

## Outstanding issues and items that need the owner
1. **Email.** It was supplied as "ekail artncraft.info@gmail.com", which contains a space and looks like a typo. The site currently uses `artncraft.info@gmail.com` as our reading of it. Please confirm it works, then set `emailConfirmed: true`.
2. **Address.** 9521 Sunset Dr, Atlanta, GA 30398, USA has not been verified. Confirm it, including the ZIP code, then set `addressConfirmed: true`.
3. **Domain.** It is still the `example.com` placeholder. Set `SITE_URL` in Amplify.
4. **Photography.** Unsplash, Pexels and Wikimedia were blocked in the build environment, so the site uses original illustrations instead of real photos.
5. **GTM container contents.** These were not visible to us. Check them in GTM Preview, make sure tags respect consent, and update the policies if you add non-Google or advertising tags. The CSP blocks Custom HTML tags.
6. **Redirects.** Paste `amplify-redirects.json` into the Amplify console. Amplify does not read redirects from the repository.
7. **Real-world measurements.** Field Core Web Vitals and Search Console data will only exist after launch.
8. **Manual screen-reader test.** Recommended before launch.

## Deployment status
- The code is pushed to GitHub and ready for Amplify.
- Until `AC_PRODUCTION=true` and the confirmations are set, Amplify deploys a noindex **preview**.
- No live deployment has been made or verified from here.

We make no claim that the site is Google Ads approved, guaranteed by Google, or guaranteed to rank.
