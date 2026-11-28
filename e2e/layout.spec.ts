import { devices, expect, test, type Locator, type Page } from "@playwright/test";

// Makes a fresh worker from the seed and sets its cookie on the page, so no two tests share a record.
async function freshWorker(page: Page, as: "ramesh" | "selvi" | "empty") {
  const response = await page.request.post("/api/test/worker", { data: { as } });
  expect(response.status()).toBe(200);
}

// Nothing reaches past either side of the window. Fixed and portalled elements, the dock and the sheets, don't widen
// the page's scroll area, so every element is measured as well as the page.
async function expectNoSidewaysScroll(page: Page) {
  const { width, scrollWidth, outside } = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [...document.body.querySelectorAll("*")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && (box.left < -0.5 || box.right > width + 0.5);
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute("class") ?? ""}`);
    return { width, scrollWidth: document.documentElement.scrollWidth, outside };
  });
  expect(scrollWidth).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
}

async function expectCentredColumn(page: Page, locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("the element to measure isn't on screen");
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(box.width).toBeLessThanOrEqual(480);
  expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(1);
}

test.describe("at 360 by 800", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  for (const as of ["ramesh", "selvi", "empty"] as const) {
    test(`Home for ${as} doesn't scroll sideways`, async ({ page }) => {
      await freshWorker(page, as);
      await page.goto("/");
      await expectNoSidewaysScroll(page);
    });
  }

  test("each balance card's strip is four Monday-start weeks, its 28 marks on one row", async ({ page }) => {
    await freshWorker(page, "ramesh");
    await page.goto("/");
    const cards = await page.getByRole("article").all();
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      await expect(card.locator(".dm-week")).toHaveCount(4);
      const days = card.locator(".dm-day");
      await expect(days).toHaveCount(28);
      const tops = await days.evaluateAll((marks) => new Set(marks.map((mark) => Math.round(mark.getBoundingClientRect().top))).size);
      expect(tops).toBe(1);
    }
  });

  test("Home with Everything open doesn't scroll sideways", async ({ page }) => {
    await freshWorker(page, "ramesh");
    await page.goto("/");
    await page.getByRole("button", { name: "सब कुछ" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("Home with the no-key sheet open doesn't scroll sideways", async ({ page }) => {
    const { elevenlabs } = await (await page.request.get("/api/status")).json();
    test.skip(elevenlabs === true, "this copy has an ElevenLabs key");
    await freshWorker(page, "ramesh");
    await page.goto("/");
    await page.getByRole("button", { name: "बात करें" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test.describe("at 1280 by 800", () => {
  // The desktop profile without its browser type, which a describe block can't change.
  const { defaultBrowserType: _, ...desktop } = devices["Desktop Chrome"];
  test.use({ ...desktop, viewport: { width: 1280, height: 800 } });

  test("the column, the dock and an open sheet are at most 480px wide and centred", async ({ page }) => {
    await freshWorker(page, "empty");
    await page.goto("/");
    await expectCentredColumn(page, page.getByRole("main"));
    await expectCentredColumn(page, page.locator(".dm-dockbar"));
    await page.getByRole("button", { name: "सब कुछ" }).click();
    await expectCentredColumn(page, page.getByRole("dialog"));
  });
});
