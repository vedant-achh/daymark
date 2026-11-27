import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Home greets the seeded worker and has no serious accessibility violation", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toContainText("रमेश");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))).toEqual([]);
});
