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
  // The dock is a named landmark, so a screen reader's landmark list reaches it. axe's region rule alone can't show
  // this: it lets a button stand outside a landmark, and the dock holds only buttons.
  await expect(page.getByRole("region", { name: "नई एंट्री" }).getByRole("button")).toHaveCount(3);
  const { violations } = await new AxeBuilder({ page }).analyze();
  // Nothing serious or critical, and no content outside a landmark.
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical" || v.id === "region");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
});

test("Back closes Everything, stays on Home and gives focus back to Everything", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const everything = page.getByRole("button", { name: "सब कुछ" });
  await everything.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "everything");
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await expect(everything).toBeFocused();
});

test("a failed demo switch stays on Home, says to tap again, and the button works again", async ({ page }) => {
  await page.route("**/api/demo", (route) => route.fulfill({ status: 500 }));
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("नमस्ते, रमेश");
  const button = page.getByRole("button", { name: "दूसरा डेमो देखें" });
  await button.click();
  await expect(page.getByRole("alert").filter({ hasText: "दूसरा डेमो नहीं खुला। फिर से दबाइए।" })).toBeVisible();
  await expect(heading).toHaveText("नमस्ते, रमेश");
  await page.unroute("**/api/demo");
  await button.click();
  await expect(heading).toContainText("செல்வி");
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
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "nokey");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await expect(mic).toBeFocused();
  // Escape took the sheet's entry off the history, so the next Back leaves Home instead of landing on it again.
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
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
