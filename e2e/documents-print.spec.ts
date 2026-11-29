import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { freshWorker, openTodayCard } from "./helpers";

// Makes the full record through the route, as the Documents screen will, and returns the page's address.
async function makeRecord(page: Page): Promise<string> {
  const response = await page.request.post("/api/documents", { data: { kind: "record" } });
  expect(response.status()).toBe(200);
  const { id } = (await response.json()) as { id: string };
  return `/documents/${id}`;
}

const loadedFamilies = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family);
  });

test("a made record opens as an A4 page", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto(await makeRecord(page));
  await expect(page.getByRole("heading", { level: 1, name: "पूरा रिकॉर्ड" })).toBeVisible();
  await expect(page.getByText("यह आपका अपना रखा हुआ रिकॉर्ड है। इसे लेबर ऑफ़िस, हेल्पलाइन या बोर्ड को दिखा सकते हैं। यह सरकारी दस्तावेज़ नहीं है।")).toBeVisible();
  await expect(page.getByText(/^आखिरी रसीद: [0-9a-f]{8}$/)).toBeVisible();
  await expect(page.getByRole("region", { name: "नई एंट्री" })).toBeHidden();
  await expect(page.locator("article.dm-doc")).toHaveAttribute("lang", "hi");
});

test("it prints with the dock and buttons hidden and the Anek fonts loaded", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto(await makeRecord(page));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".dm-doc-bar")).toBeHidden();
  await expect(page.getByRole("button", { name: "PDF सहेजें" })).toBeHidden();
  await expect(page.getByRole("button", { name: "भेजें" })).toBeHidden();
  await expect(page.getByRole("region", { name: "नई एंट्री" })).toBeHidden();
  const families = await loadedFamilies(page);
  expect(families.some((family) => family.includes("Anek") && family.includes("Devanagari")), families.join(", ")).toBe(true);
  const pdf = await page.pdf({ format: "A4" });
  expect(pdf.byteLength).toBeGreaterThan(10_000);
  // Read once from a PDF of this page: its subset fonts are named like "AAAAAA+Anek-Devanagari-Medium-SemiBold".
  expect(pdf.includes("+Anek-Devanagari-")).toBe(true);
});

test("a Tamil page loads the Tamil face", async ({ page }) => {
  await freshWorker(page, "selvi");
  await page.goto(await makeRecord(page));
  await expect(page.locator("article.dm-doc")).toHaveAttribute("lang", "ta");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("முழுப் பதிவேடு");
  const families = await loadedFamilies(page);
  expect(families.some((family) => family.includes("Anek") && family.includes("Tamil")), families.join(", ")).toBe(true);
});

test("a frozen document stays as it was", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const first = await makeRecord(page);
  await page.goto(first);
  const before = await page.locator(".dm-doc-receipt").innerText();
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  await expect(page.getByText("सहेज लिया").first()).toBeVisible();
  await page.goto(first);
  await expect(page.locator(".dm-doc-receipt")).toHaveText(before);
  await page.goto(await makeRecord(page));
  await expect(page.locator(".dm-doc-receipt")).not.toHaveText(before);
});

test("another worker's document is not found", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const address = await makeRecord(page);
  await freshWorker(page, "ramesh");
  const response = await page.goto(address);
  expect(response?.status()).toBe(404);
});

test("भेजें falls back to copying", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await freshWorker(page, "ramesh");
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
  await page.goto(await makeRecord(page));
  await page.getByRole("button", { name: "भेजें" }).click();
  await expect(page.getByText("कॉपी हो गया, अब किसी को भी चिपकाकर भेजें")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^पूरा रिकॉर्ड,/);
});

test("a cross-site POST is refused", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const response = await page.request.post("/api/documents", { data: { kind: "record" }, headers: { origin: "https://evil.example" } });
  expect(response.status()).toBe(403);
});

test("the document page has no serious or critical accessibility violation", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto(await makeRecord(page));
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
});
