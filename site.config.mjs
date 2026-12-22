// ---------------------------------------------------------------------------
// Art & Craft — central site configuration
// Every page reads publisher details from this file. Update values here only.
// ---------------------------------------------------------------------------
// Items marked CONFIRM must be verified by the owner before a production build.
// Unconfirmed items are listed as warnings at the end of every build.

const { AWS_APP_ID, AWS_BRANCH } = process.env;
const amplifyUrl = AWS_APP_ID && AWS_BRANCH ? `https://${AWS_BRANCH.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.${AWS_APP_ID}.amplifyapp.com` : null;

export default {
  // --- Identity -------------------------------------------------------------
  siteName: "Art & Craft",
  tagline: "Practical art tutorials, DIY projects and creative ideas",
  language: "en-US",
  locale: "en_US",

  // Live HTTPS address (no trailing slash), used for canonical links and the sitemap:
  // 1. SITE_URL, if set (use this for a custom domain);
  // 2. otherwise the app's own amplifyapp.com address, which Amplify supplies during a build;
  // 3. otherwise a placeholder, for local builds only.
  siteUrl: process.env.SITE_URL || amplifyUrl || "https://example.com",

  // --- Publisher ------------------------------------------------------------
  publisherName: "Art & Craft",
  copyrightOwner: "Art & Craft",

  // CONFIRM: the supplied email was "ekail artncraft.info@gmail.com" (contains a space and
  // what looks like a typo of "email"). The value below is our reading of it and is NOT
  // confirmed. Set emailConfirmed to true only after a test message has been received.
  publisherEmail: "artncraft.info@gmail.com",
  publisherEmailAsSupplied: "ekail artncraft.info@gmail.com",
  emailConfirmed: false,

  // Editorial and privacy contacts default to the publisher email. Change if separate
  // mailboxes are set up.
  editorialEmail: null, // null = use publisherEmail
  privacyEmail: null, // null = use publisherEmail

  // CONFIRM: the address must be verified and authorized for publication.
  publisherAddress: {
    streetAddress: "9521 Sunset Dr",
    addressLocality: "Atlanta",
    addressRegion: "GA",
    postalCode: "30398",
    addressCountry: "US",
  },
  addressConfirmed: false,

  // Social profiles: add only real, owned accounts, e.g. { name: "Instagram", url: "https://..." }.
  socialProfiles: [],

  // CONFIRM: public launch date (YYYY-MM-DD). Used in legal pages' "last updated" lines.
  launchDate: "2026-12-22",
  // Date the content in this repository was written; used as article publish date.
  contentDate: "2026-12-22",

  // --- Features -------------------------------------------------------------
  // Analytics: Google Tag Manager container supplied by the owner. Loaded on every page
  // with Google Consent Mode defaults set to "denied"; analytics storage is only granted
  // after the visitor clicks Accept in the cookie banner. Set to null to remove GTM.
  // If you add tags inside GTM (e.g. GA4, ads), update the Privacy and Cookie policies
  // and, for non-Google tags, the Content-Security-Policy in src/build.mjs.
  analytics: { provider: "gtm", containerId: "GTM-W2GFC797" },
  advertising: { enabled: false, affiliateLinks: false, sponsoredContent: false },

  // Homepage article expansion: "preview" shows the article's introduction, materials and
  // outline (avoids duplicating every full article on the homepage). "full" shows the
  // complete article text.
  homepageExpansion: "preview",

  // Search Console: paste the token from the HTML-tag method here (content value only),
  // or verify via DNS (recommended) and leave null. Never use a made-up value.
  googleSiteVerification: null,
};
