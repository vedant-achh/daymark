import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { freshWorker } from "./helpers";

test("Home greets the seeded worker and has no serious accessibility violation", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toContainText("रमेश");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))).toEqual([]);
});

test("a root layout that fails shows the global error screen, in Hindi with English beneath", async ({ page }) => {
  // Selvi reads English, so a Hindi heading on <html lang="hi"> can only come from the screen that doesn't know her.
  await freshWorker(page, "selvi", "missing");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "यह स्क्रीन नहीं खुल पाई।" })).toBeVisible();
  await expect(page.locator('p[lang="en"]')).toHaveText("This screen didn't open.");
  await expect(page.getByRole("button", { name: /फिर से कोशिश करें/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
});
