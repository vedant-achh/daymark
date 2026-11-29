import type { NextConfig } from "next";

// Report-Only first (S16). connect-src is 'self' alone until the SDK's origins are measured in the browser (agent spike, Step 7).
// media-src: the read-back's audio is fetched from our own route and played from a blob.
const csp = "connect-src 'self'; media-src 'self' blob:";

const config: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite"],
  // next dev would otherwise write a managed AGENTS.md whenever it detects an AI agent.
  agentRules: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Permissions-Policy", value: "microphone=(self)" },
          { key: "Content-Security-Policy-Report-Only", value: csp },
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
