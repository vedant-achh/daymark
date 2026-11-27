import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite"],
  // next dev would otherwise write a managed AGENTS.md whenever it detects an AI agent.
  agentRules: false,
};

export default config;
