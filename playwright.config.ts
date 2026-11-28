import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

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
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
