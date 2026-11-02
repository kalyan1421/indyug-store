import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
// HTTPS-only headers apply when the site really is served over HTTPS (not a local `next start`).
const https = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";

// Content Security Policy: only this site plus what checkout, sign-in and analytics need.
// Next.js injects small inline scripts, so script-src keeps 'unsafe-inline' (a nonce would force every page
// to render per request and lose static caching); everything else is locked to named origins.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://*.razorpay.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self'",
  `connect-src 'self' ${supabaseOrigin} https://api.razorpay.com https://*.razorpay.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com${dev ? " ws: wss:" : ""}`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(https ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")" },
  ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }, // Razorpay may open bank pages
];

// Product photos uploaded in the admin are served from Supabase Storage.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: supabaseHost.protocol.replace(":", "") as "http" | "https", hostname: supabaseHost.hostname, port: supabaseHost.port, pathname: "/storage/v1/object/public/**" }]
      : [],
    // local `supabase start` serves images from 127.0.0.1; never allowed in production
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" && supabaseHost?.hostname === "127.0.0.1",
  },
  experimental: { serverActions: { bodySizeLimit: "5mb" } }, // admin photo uploads
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // The Oil guide articles moved to the blog (2026-11). /guide itself stays: the "which oil for what" page.
  async redirects() {
    return [
      { source: "/guide/:slug", destination: "/blog/:slug", permanent: true },
      { source: "/te/guide/:slug", destination: "/te/blog/:slug", permanent: true },
    ];
  },
};

// Sentry wraps the build: error reporting through /monitoring (not blocked by ad blockers), and source maps
// uploaded only when SENTRY_AUTH_TOKEN is set (on Vercel). Without a DSN the SDK stays off.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
  tunnelRoute: "/monitoring",
  silent: !process.env.CI,
  telemetry: false,
});
