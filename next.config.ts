import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

// PostHog is now reverse-proxied through /ingest (see rewrites() below), so the
// browser never talks to *.i.posthog.com / *-assets.i.posthog.com directly —
// no CSP entries needed for those hosts anymore, and it's harder for ad
// blockers to pattern-match and drop the requests.
const POSTHOG_INGEST_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
const POSTHOG_ASSET_HOST  = POSTHOG_INGEST_HOST.replace(".i.posthog.com", "-assets.i.posthog.com");

const ContentSecurityPolicy = [
  "default-src 'self'",
  // Next.js App Router requires unsafe-inline + unsafe-eval for hydration scripts
  // Google Ads (gtag.js) conversion tracking — googletagmanager.com loads gtag.js itself;
  // googleads.g.doubleclick.net loads a separate view-through-conversion script
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://in.heycatch.ai https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  // Supabase storage (covers any project ref), Google user avatars, Stripe branding
  // Google Ads conversion pixel (googletagmanager.com's own image-beacon fallback, plus doubleclick.net)
  "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://lh3.googleusercontent.com https://q.stripe.com https://www.google.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com",
  "font-src 'self' data:",
  // Supabase storage uploads are initiated from the browser directly
  // Google Ads (gtag.js) beacon/conversion calls, incl. ad.doubleclick.net which
  // is where the actual conversion-tracking beacon posts (googleads.g.doubleclick.net is just the script host).
  // pagead2.googlesyndication.com/ccm/collect is the gtag page_view/conversion beacon (fetch + img fallback);
  // it was CSP-blocked on every page until Nov 22 2026 (also added to img-src above).
  "connect-src 'self' https://*.supabase.co https://api.stripe.com https://*.ingest.us.sentry.io https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://pagead2.googlesyndication.com https://in.heycatch.ai",
  // Stripe 3D Secure and payment frames.
  // Plus the video/music hosts extractVideoEmbed() (course lessons) and
  // resolveTrackLink() (music pages) rewrite author-supplied URLs to. Without
  // them the <iframe> is blocked outright and the area renders as an empty
  // grey box — which is what every YouTube course lesson did until Aug 24
  // 2026, and what every Spotify track did until this was caught: the code
  // called Spotify embeddable but this directive never allowed its frame, so
  // the "Play" button opened a Now-Playing panel with nothing in it.
  "frame-src https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://open.spotify.com https://challenges.cloudflare.com",
  "media-src 'self' https://*.supabase.co https://*.amazonaws.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
].join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options",           value: "SAMEORIGIN"                   },
  { key: "X-Content-Type-Options",    value: "nosniff"                      },
  { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",        value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy",   value: ContentSecurityPolicy         },
];

const nextConfig: NextConfig = {
  // Baked at build time so the super-admin build stamp can show when prod was deployed.
  env: {
    BUILD_TIME: new Date().toISOString(),
  },
  // Required alongside the /ingest/decide rewrite below — PostHog's reverse-proxy
  // docs call this out explicitly, otherwise Next.js's own trailing-slash
  // redirect can interfere with that specific rewrite.
  skipTrailingSlashRedirect: true,
  // The press kit flyer reads its fonts from disk at request time.
  outputFileTracingIncludes: {
    "/api/admin/press-kit/**": ["./src/assets/press-kit-fonts/*"],
  },
  async redirects() {
    return [
      // HeyCatch channel attribution: single-character paths (/a-/z, /0-/9) carry the
      // short-link code into utm params. No real route uses a one-character path.
      {
        source: "/:l([a-z0-9])",
        destination: "/?utm_source=heycatch&utm_campaign=:l",
        permanent: false,
      },
      // Nov 2026: the HeyCatch-powered /blog/guides section was removed (trial ended,
      // no traffic). Old URLs go to the main guides index.
      // Dec 2026: Book Promo moved from its working name /admin/press-kit (query string kept).
      { source: "/admin/press-kit", destination: "/admin/book-promo", permanent: true },
      { source: "/blog/guides", destination: "/guides", permanent: true },
      { source: "/blog/guides/:slug", destination: "/guides", permanent: true },
      // These two blog posts duplicated existing Guide articles on the exact
      // same topic (confirmed via Search Console — Google was declining to
      // index the blog versions). Posts unpublished in the CMS; redirect
      // catches old links/bookmarks/cached search results.
      {
        source: "/blog/how-to-build-email-list-as-author",
        destination: "/guides/building-your-first-author-email-list",
        permanent: true,
      },
      {
        source: "/blog/how-to-sell-books-directly-to-readers",
        destination: "/guides/what-is-direct-book-selling",
        permanent: true,
      },
      // Oct 2026 SEO audit: near-duplicate and thin pages folded into the stronger
      // page on the same topic. Each is unpublished in the CMS; these redirects
      // keep old links and indexed URLs working.
      {
        source: "/blog/author-branding",
        destination: "/guides/what-is-author-branding",
        permanent: true,
      },
      {
        source: "/blog/direct-sales-for-authors",
        destination: "/guides/what-is-direct-book-selling",
        permanent: true,
      },
      {
        source: "/guides/direct-sales-vs-amazon",
        destination: "/guides/what-is-direct-book-selling",
        permanent: true,
      },
      {
        source: "/guides/why-every-author-needs-a-website",
        destination: "/guides/what-is-an-author-website",
        permanent: true,
      },
      {
        source: "/news/whats-new-june-2026",
        destination: "/news/june-mid-month-update-2026",
        permanent: true,
      },
      {
        source: "/guides/what-is-an-arc",
        destination: "/guides/what-is-an-arc-program",
        permanent: true,
      },
      // Oct 2026 SEO audit, thin-page merges: three guides absorb five shorter ones.
      {
        source: "/guides/author-website-mistakes",
        destination: "/guides/author-website-homepage-checklist",
        permanent: true,
      },
      {
        source: "/guides/best-author-website-examples",
        destination: "/guides/author-website-homepage-checklist",
        permanent: true,
      },
      {
        source: "/guides/getting-started-guide",
        destination: "/guides/what-is-authorloft",
        permanent: true,
      },
      {
        source: "/guides/welcome-email-sequence-for-authors",
        destination: "/guides/building-your-first-author-email-list",
        permanent: true,
      },
      {
        source: "/guides/reader-magnets-explained",
        destination: "/guides/building-your-first-author-email-list",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/robots.txt",  destination: "/api/internal/robots" },
      { source: "/sitemap.xml", destination: "/api/internal/sitemap" },
      // PostHog reverse proxy — order matters, specific routes before the catch-all
      { source: "/ingest/static/:path*", destination: `${POSTHOG_ASSET_HOST}/static/:path*` },
      { source: "/ingest/decide",        destination: `${POSTHOG_INGEST_HOST}/decide` },
      { source: "/ingest/:path*",        destination: `${POSTHOG_INGEST_HOST}/:path*` },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      // Amazon product images (used in seed data)
      {
        protocol: "https",
        hostname: "m.media-amazon.com",
      },
      {
        protocol: "https",
        hostname: "images-na.ssl-images-amazon.com",
      },
      // AWS S3 (for uploaded covers)
      {
        protocol: "https",
        hostname: "*.amazonaws.com",
      },
      // Supabase storage (if used for images)
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      // Google Books API cover thumbnails
      {
        protocol: "https",
        hostname: "books.google.com",
      },
      // Open Library cover images (fallback for KDP / self-published ISBNs)
      {
        protocol: "https",
        hostname: "covers.openlibrary.org",
      },
      // Unsplash (demo author images)
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Allow any HTTPS hostname so authors can paste URLs from any site
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: true,
  widenClientFileUpload: true,
  disableLogger: true,
  automaticVercelMonitors: true,
});
