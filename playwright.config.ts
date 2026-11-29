import { defineConfig, devices } from "@playwright/test";

// Playwright reuses a server already on its port, so each worktree tests on a port of its own: PORT=3102 pnpm e2e.
const port = process.env.PORT ?? "3000";
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  // Phone first: Chromium at 412 by 839 with touch. e2e/layout.spec.ts switches to a desktop window where it needs one.
  projects: [{ name: "chromium", use: { ...devices["Pixel 7"] } }],
  // With no BASE_URL, start the dev server (or reuse one that is already up).
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm dev --port ${port}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
