import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { freshWorker, openTodayCard, TODAY_CARD } from "./helpers";

// Nothing reaches past either side of the window. Fixed and portalled elements, the dock and the sheets, don't widen
// the page's scroll area, so every element is measured as well as the page.
async function expectNoSidewaysScroll(page: Page) {
  // Measured at rest: the paid-and-owed bar slides in from its start, inside a track that clips it.
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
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

// The screens past Home, each with the sheet it opens: the employers list, Ramesh's first employer and the Board.
async function screens(page: Page): Promise<Array<{ path: string; sheet: string }>> {
  await page.goto("/employers");
  const employer = await page.getByRole("list", { name: "ठेकेदार" }).getByRole("link").first().getAttribute("href");
  if (!employer) throw new Error("the employers list has no link to an employer");
  return [
    { path: "/employers", sheet: "ठेकेदार जोड़ें" },
    { path: employer, sheet: "बदलें" },
    { path: "/board", sheet: "छूटे दिन लिखें" },
  ];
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

  test("global-error's button keeps both of its lines clear of the pill's edge", async ({ page }) => {
    await freshWorker(page, "selvi", "missing");
    await page.goto("/");
    const button = page.getByRole("button", { name: /फिर से कोशिश करें/ });
    await expect(button).toBeVisible();
    const { height, gaps } = await button.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const lines = [...el.querySelectorAll("span")].map((span) => span.getBoundingClientRect());
      return { height: box.height, gaps: lines.flatMap((line) => [line.top - box.top, box.bottom - line.bottom]) };
    });
    expect(height).toBeGreaterThanOrEqual(48);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(8);
  });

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

  test("hand entry, the card over it and the saved toast don't scroll sideways", async ({ page }) => {
    await freshWorker(page, "ramesh");
    await page.goto("/");
    const { form, card } = await openTodayCard(page);
    await expect(form).toBeAttached();
    await expectNoSidewaysScroll(page);
    await page.goBack();
    await expect(card).toBeHidden();
    await expectNoSidewaysScroll(page);
    await form.getByRole("button", { name: "आगे" }).click();
    await page.getByRole("dialog", { name: TODAY_CARD }).getByRole("button", { name: "सही" }).click();
    await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("the employers list, an employer and the Board don't scroll sideways, with or without their sheet open", async ({ page }) => {
    await freshWorker(page, "ramesh");
    for (const { path, sheet } of await screens(page)) {
      await page.goto(path);
      await expectNoSidewaysScroll(page);
      await page.getByRole("button", { name: sheet, exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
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

  test("on the employers list, an employer and the Board, the column, the dock and an open sheet are centred", async ({ page }) => {
    await freshWorker(page, "ramesh");
    for (const { path, sheet } of await screens(page)) {
      await page.goto(path);
      await expectNoSidewaysScroll(page);
      await expectCentredColumn(page, page.getByRole("main"));
      await expectCentredColumn(page, page.locator(".dm-dockbar"));
      await page.getByRole("button", { name: sheet, exact: true }).click();
      await expectCentredColumn(page, page.getByRole("dialog"));
    }
  });
});
