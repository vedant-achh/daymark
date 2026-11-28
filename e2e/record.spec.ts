import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Makes a fresh worker from the seed and sets its cookie on the page, so no two tests share a record.
async function freshWorker(page: Page, as: "ramesh" | "selvi" | "empty") {
  const response = await page.request.post("/api/test/worker", { data: { as } });
  expect(response.status()).toBe(200);
}

test("Home shows Ramesh's record", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
  await expect(page.getByText("बोर्ड: 84 / 90 दिन, 6 बाकी")).toBeVisible();
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹3,700 बाकी");
  await expect(page.getByRole("article", { name: "गुप्ता जी" })).toContainText("हिसाब पूरा");
  await expect(page.getByRole("list", { name: "हाल की एंट्री" }).getByRole("listitem")).toHaveCount(5);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))).toEqual([]);
});

test("the demo switch goes to the other demo worker and back", async ({ page }) => {
  // No cookie: Home is the slugged Ramesh. Switching changes only the cookie, never the record.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
  await page.getByRole("button", { name: "दूसरा डेमो देखें" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("செல்வி");
  await expect(page.getByText("Platform days this year: 125")).toBeVisible();
  await page.getByRole("button", { name: "See the other demo" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
});

test("Talk with no key explains, and Escape gives focus back to the mic", async ({ page }) => {
  await freshWorker(page, "empty");
  const { elevenlabs } = await (await page.request.get("/api/status")).json();
  test.skip(elevenlabs === true, "this copy has an ElevenLabs key");
  await page.goto("/");
  const mic = page.getByRole("button", { name: "बात करें" });
  await mic.click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("key not set");
  await expect(sheet).toContainText("ELEVENLABS_API_KEY");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(mic).toBeFocused();
});

test("a changed signature falls back to the demo", async ({ page, context }) => {
  await freshWorker(page, "selvi");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("செல்வி");
  const cookie = (await context.cookies()).find((c) => c.name === "dm_w");
  if (!cookie) throw new Error("the test worker route set no dm_w cookie");
  // The first character, because the last one carries spare bits that a base64 decoder can ignore.
  const [id, signature = ""] = cookie.value.split(".");
  const changed = `${signature.startsWith("A") ? "B" : "A"}${signature.slice(1)}`;
  await context.addCookies([{ ...cookie, value: `${id}.${changed}` }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
});
