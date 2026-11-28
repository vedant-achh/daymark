import { expect, test, type Page } from "@playwright/test";

// /test/animated-list starts with the rows one, two and three, passed oldest first, and "Add two" appends four and five.
const rows = (page: Page) => page.locator("[data-row]");
type Seen = Record<string, { at: number; opacity: string; transform: string }>;

// From here on, notes when each row first reaches the DOM, with its wrapper's inline opacity and transform then.
async function watchRows(page: Page) {
  await page.evaluate(() => {
    const seen: Seen = {};
    Object.assign(window, { seen });
    new MutationObserver(() => {
      for (const el of document.querySelectorAll<HTMLElement>("[data-row]")) {
        const row = el.dataset.row ?? "";
        const wrapper = el.parentElement;
        if (!(row in seen) && wrapper) {
          seen[row] = { at: performance.now(), opacity: wrapper.style.opacity, transform: wrapper.style.transform };
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
}

async function addTwo(page: Page): Promise<Seen> {
  await page.goto("/test/animated-list");
  await expect(rows(page)).toHaveText(["three", "two", "one"]);
  await watchRows(page);
  await page.getByRole("button", { name: "Add two" }).click();
  await expect(rows(page)).toHaveText(["five", "four", "three", "two", "one"]);
  return page.evaluate(() => (window as unknown as { seen: Seen }).seen);
}

test.describe("before any script runs", () => {
  test.use({ javaScriptEnabled: false });

  test("the server HTML shows every row, newest on top", async ({ page }) => {
    await page.goto("/test/animated-list");
    await expect(rows(page)).toHaveText(["three", "two", "one"]);
    for (const row of await rows(page).all()) {
      await expect(row).toBeVisible();
      await expect(row.locator("..")).toHaveCSS("opacity", "1");
    }
  });
});

test("rows added later step in from 0.96 scale, about 40 ms apart, on top", async ({ page }) => {
  const seen = await addTwo(page);
  expect(seen.four).toMatchObject({ opacity: "0", transform: "scale(0.96)" });
  const gap = (seen.five?.at ?? 0) - (seen.four?.at ?? 0);
  expect(gap).toBeGreaterThanOrEqual(30);
  expect(gap).toBeLessThan(200);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("added rows show at once", async ({ page }) => {
    const seen = await addTwo(page);
    expect((seen.five?.at ?? Infinity) - (seen.four?.at ?? 0)).toBeLessThan(10);
  });
});
