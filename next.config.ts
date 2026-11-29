import type { NextConfig } from "next";

// Report-Only first (S16). connect-src is 'self' alone until the SDK's origins are measured in the browser (agent spike, Step 7).
// media-src: the read-back's audio is fetched from our own route and played from a blob.
// img-src: the photos kept on an entry are shown from blobs made in the browser (lib/photos.ts).
const csp = "connect-src 'self'; media-src 'self' blob:; img-src 'self' blob: data:";

// The build id the service worker register reads (NEXT_PUBLIC_BUILD_ID), so each deploy names its own offline cache.
const buildId = process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now());

const config: NextConfig = {
  output: "standalone",
  // A second build can run beside a dev server without clobbering .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  serverExternalPackages: ["@electric-sql/pglite"],
  // The migrations run at start (lib/db/client.ts) and are read from disk, which tracing can't see.
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*"], "/**/*": ["./drizzle/**/*"] },
  // next dev would otherwise write a managed AGENTS.md whenever it detects an AI agent.
  agentRules: false,
  // The browser's own router cache: a screen visited in the last 30 s (dynamic) comes back with no request, and Back is
  // instant. It lives in that tab only. Every write calls router.refresh(), which empties it.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  async headers() {
    return [
      // Icons are not fingerprinted, so a day fresh and a week stale-while-revalidate rather than immutable.
      {
        source: "/:file(icon-192.png|icon-512.png|icon-maskable-512.png|apple-touch-icon.png|icon.svg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "Permissions-Policy", value: "microphone=(self)" },
          { key: "Content-Security-Policy-Report-Only", value: csp },
        ],
      },
      // HTTPS only: a header on plain http is ignored by browsers and would pin a local run to https. The proxy in front
      // says which it was with x-forwarded-proto. upgrade-insecure-requests is ignored while the CSP is Report-Only; it takes
      // effect when the policy is enforced (S16).
      {
        source: "/:path*",
        has: [{ type: "header", key: "x-forwarded-proto", value: "https" }],
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Content-Security-Policy-Report-Only", value: `${csp}; upgrade-insecure-requests` },
        ],
      },
      // Next's PWA guide: the worker is never cached, so a new one is always found, and it runs under its own CSP.
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default config;
