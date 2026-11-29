import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  // eslint-config-next's own ignores, plus the folders that exist only on this machine.
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".superpowers/**",
    ".playwright-mcp/**",
    ".vercel/**",
    "daymark-phone-test/**",
  ]),
  // read.ts drops createdAt with `const { createdAt: _, ...worker } = row`. Ignoring rest siblings keeps that idiom.
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] } },
  // Animate UI's controlled-state hook, kept as its registry ships it so every part that shares it matches: it copies
  // a controlled value into state in an effect.
  { files: ["hooks/use-controlled-state.tsx"], rules: { "react-hooks/set-state-in-effect": "off" } },
  // The typescript preset (typescript-eslint "recommended") leaves this rule off. Non-null assertions are banned outside tests.
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-non-null-assertion": "error" },
  },
]);
