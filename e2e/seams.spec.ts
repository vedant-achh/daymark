import { expect, test } from "@playwright/test";

test("Everything lists Help, Settings and About", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "सब कुछ" }).click();
  const sheet = page.getByRole("dialog", { name: "सब कुछ" });
  await expect(sheet.getByRole("link", { name: "मदद" })).toHaveAttribute("href", "/help");
  await expect(sheet.getByRole("link", { name: "सेटिंग्स" })).toHaveAttribute("href", "/settings");
  await expect(sheet.getByRole("link", { name: "Daymark के बारे में" })).toHaveAttribute("href", "/about");
});

test("the dock hides on /start and /about", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "नई एंट्री" })).toBeVisible();
  for (const path of ["/start", "/about"]) {
    await page.goto(path);
    await expect(page.getByRole("region", { name: "नई एंट्री" })).toHaveCount(0);
  }
});

test("the demo banner offers start your own", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "अपना शुरू करें" })).toHaveAttribute("href", "/start");
  // Ramesh's other demo is Selvi, and hers leads back to Ramesh.
  await page.getByRole("button", { name: "दूसरा डेमो देखें" }).click();
  const back = page.getByRole("button", { name: "See the other demo" });
  await expect(back).toBeVisible();
  await expect(page.getByRole("link", { name: "Start your own" })).toHaveAttribute("href", "/start");
  await back.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
});
test("text size comes from the prefs cookie", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "dm_p", value: "1.200.1", url: baseURL ?? "http://localhost:3109" }]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-size", "200");
});

test("text size doubles the type, not just the root", async ({ page, context, baseURL }) => {
  const url = baseURL ?? "http://localhost:3109";
  const size = async (prefs: string) => {
    await context.addCookies([{ name: "dm_p", value: prefs, url }]);
    await page.goto("/");
    return page.locator("p.body").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  };
  const normal = await size("1.100.1");
  expect(normal).toBe(18);
  expect(await size("1.200.1")).toBe(normal * 2);
});
