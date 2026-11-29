import type { NextConfig } from "next";

// Report-Only first (S16). connect-src is 'self' alone until the SDK's origins are measured in the browser (agent spike, Step 7).
const csp = "connect-src 'self'";

const config: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite"],
  // next dev would otherwise write a managed AGENTS.md whenever it detects an AI agent.
  agentRules: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Permissions-Policy", value: "microphone=(self)" },
        { key: "Content-Security-Policy-Report-Only", value: csp },
      ],
    }];
  },
};

export default config;
