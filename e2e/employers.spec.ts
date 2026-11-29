import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { freshWorker } from "./helpers";

// The last ₹ figure in a line, in rupees: "24 पूरे दिन × ₹600 = ₹14,400" is 14400.
const lastRupees = (text: string) => {
  const figures = [...text.matchAll(/₹([\d,]+(?:\.\d{2})?)/g)];
  const last = figures.at(-1)?.[1];
  if (last === undefined) throw new Error(`no ₹ figure in "${text}"`);
  return Number(last.replaceAll(",", ""));
};

// Opens an employer's screen from the employers list, and returns its id from the URL. A row's link reads the whole
// row, starting with the name.
async function openEmployer(page: Page, name: string): Promise<string> {
  await page.goto("/employers");
  await page.getByRole("link", { name }).click();
  await expect(page).toHaveURL(/\/employer\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split("/").at(-1) ?? "";
}

// Nothing serious or critical, and no content outside a landmark, as on Home.
async function expectNoAxeProblems(page: Page) {
  // Contrast is measured once the screen has settled: mid-fade, the Board's strip labels are lighter than they end.
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical" || v.id === "region");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
}

test("an employer's sum adds up: शर्मा जी shows ₹3,700 बाकी, and यह कैसे बना's figures come to it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const id = await openEmployer(page, "शर्मा जी");
  const main = page.getByRole("main");
  await expect(main).toContainText("₹3,700 बाकी");
  await expect(page.getByRole("link", { name: "लॉग में देखें" })).toHaveAttribute("href", `/log?employer=${id}`);
  await page.getByText("यह कैसे बना").click();
  // One line per rate period, then what was taken off, ending on the owed figure.
  const work = main.getByRole("list", { name: "काम" }).getByRole("listitem");
  await expect(work).toHaveText(["24 पूरे दिन × ₹600 = ₹14,400", "23 पूरे दिन, 1 आधा दिन × ₹700 = ₹16,450"]);
  const takenOff = main.getByRole("list", { name: "इसमें से घटाए गए" }).getByRole("listitem");
  await expect(takenOff).toHaveText(["मिले ₹26,650", "एडवांस ₹500"]);
  const sum = (lines: string[]) => lines.reduce((total, line) => total + lastRupees(line), 0);
  expect(sum(await work.allInnerTexts()) - sum(await takenOff.allInnerTexts())).toBe(3700);
  await expect(main.locator("details > div > :last-child")).toHaveText("₹3,700 बाकी");
});

test("the employers list puts who owes first, the most first: शर्मा जी leads with ₹3,700 बाकी", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/employers");
  const first = page.getByRole("list", { name: "ठेकेदार" }).getByRole("listitem").first();
  await expect(first).toContainText("शर्मा जी");
  await expect(first).toContainText("₹3,700 बाकी");
});

test("Back goes back without growing history, and from a pasted employer link it lands on the list, once", async ({ page, context }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "सब कुछ" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "ठेकेदार" }).click();
  await expect(page).toHaveURL(/\/employers$/);
  await page.getByRole("link", { name: /^शर्मा जी/ }).click();
  await expect(page).toHaveURL(/\/employer\/[0-9a-f-]{36}$/);
  const employer = page.url();
  const length = await page.evaluate(() => history.length);
  const back = page.getByRole("link", { name: "पीछे जाएँ" });
  await back.click();
  await expect(page).toHaveURL(/\/employers$/);
  expect(await page.evaluate(() => history.length)).toBe(length);
  // The list was opened from Everything, so Back lands on Home with the sheet closed.
  await back.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => history.length)).toBe(length);

  // A pasted link has nothing of the app's behind it, so Back puts the list in its place.
  const pasted = await context.newPage();
  await pasted.goto(employer);
  const pastedLength = await pasted.evaluate(() => history.length);
  await pasted.getByRole("link", { name: "पीछे जाएँ" }).click();
  await expect(pasted).toHaveURL(/\/employers$/);
  expect(await pasted.evaluate(() => history.length)).toBe(pastedLength);
  await pasted.goBack();
  await expect(pasted).not.toHaveURL(/\/employer\//);
});

test("Board for Ramesh: 84 / 90 over the window, twelve month strips, the checklist and विकास जी's days", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/board");
  const main = page.getByRole("main");
  await expect(main).toContainText("84 / 90 दिन");
  const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
  const yearAgo = new Date(Date.parse(`${today}T00:00:00Z`) - 365 * 86_400_000).toISOString().slice(0, 10);
  const long = (date: string) =>
    new Intl.DateTimeFormat("hi-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(date));
  await expect(main).toContainText(`${long(yearAgo)} से ${long(today)}`);
  // Twelve strips cover the window, the first starting on its first day.
  const strips = main.getByRole("img", { name: /दिन काम$/ });
  await expect(strips).toHaveCount(12);
  const dayMonth = (date: string) =>
    new Intl.DateTimeFormat("hi-IN", { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(date));
  await expect(strips.first()).toHaveAccessibleName(new RegExp(`^${dayMonth(yearAgo)} से`));
  await expect(strips.last()).toHaveAccessibleName(new RegExp(`से ${dayMonth(today)}:`));
  const checklist = main.getByRole("list", { name: "बोर्ड क्या देखता है" });
  await expect(checklist).toContainText("उम्र 38");
  await expect(checklist).toContainText("विकास जी (घर का काम): 4 दिन, शायद न गिने जाएँ (CoSS s.2(6))");
  await expect(checklist).toContainText("किसी और बोर्ड के सदस्य: पता नहीं");
  // Each condition's tick: 38 is in the ages, 84 days is short of 90, and the other board isn't known.
  await expect(checklist.getByRole("checkbox", { name: "उम्र 38" })).toHaveAttribute("aria-checked", "true");
  await expect(checklist.getByRole("checkbox", { name: "84 / 90 दिन" })).toHaveAttribute("aria-checked", "false");
  await expect(checklist.getByRole("checkbox", { name: "किसी और बोर्ड के सदस्य: पता नहीं" })).toHaveAttribute("aria-checked", "mixed");
});

test("Board for Selvi: Swiggy 74, Zomato 51, total 125, the next-year note and last year's count", async ({ page }) => {
  await freshWorker(page, "selvi");
  await page.goto("/board");
  const main = page.getByRole("main");
  const row = (name: string) => main.getByRole("listitem").filter({ hasText: name });
  await expect(row("Swiggy")).toContainText("74 / 90 days");
  await expect(row("Zomato")).toContainText("51 / 90 days");
  await expect(row("Total")).toContainText("125 / 120 days");
  await expect(main).toContainText("This count is used next year");
  await expect(main).toContainText("Last year: 30 days");
  // Counts against the thresholds, never a verdict.
  await expect(main).not.toContainText(/eligible|entitled|you will get|guaranteed/i);
});

test("an empty worker sees teaching empty states on Home, Employers and Board", async ({ page }) => {
  await freshWorker(page, "empty");
  const lines = [
    ["/", "अभी कुछ नहीं लिखा। माइक दबाकर बोलिए: “आज शर्मा जी के यहाँ पूरा दिन, 700।”"],
    ["/employers", "पहला ठेकेदार जोड़ें"],
    ["/board", "हर लिखा हुआ दिन यहाँ गिना जाएगा।"],
  ] as const;
  for (const [path, line] of lines) {
    await page.goto(path);
    await expect(page.getByText(line, { exact: true })).toBeVisible();
    expect(await page.locator("body").innerText(), path).not.toMatch(/NaN|undefined/);
    await expectNoAxeProblems(page);
  }
});

test("adding an employer: ठेकेदार जोड़ें → वर्मा जी → सहेजें lists them with हिसाब पूरा", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/employers");
  await page.getByRole("button", { name: "ठेकेदार जोड़ें", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "ठेकेदार जोड़ें" });
  await sheet.getByLabel("नाम", { exact: true }).fill("वर्मा जी");
  await sheet.getByRole("button", { name: "सहेजें" }).click();
  await expect(sheet).toBeHidden();
  const list = page.getByRole("list", { name: "ठेकेदार" });
  await expect(list.getByRole("listitem").filter({ hasText: "वर्मा जी" })).toContainText("हिसाब पूरा");
  await expect(list.getByRole("listitem")).toHaveCount(4);
});

test("a taken name is refused: शर्मा जी again gets यह नाम पहले से है, and the list doesn't grow", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/employers");
  const rows = page.getByRole("list", { name: "ठेकेदार" }).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await page.getByRole("button", { name: "ठेकेदार जोड़ें", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "ठेकेदार जोड़ें" });
  const name = sheet.getByLabel("नाम", { exact: true });
  await name.fill("शर्मा जी");
  await sheet.getByRole("button", { name: "सहेजें" }).click();
  await expect(name).toHaveAccessibleDescription("यह नाम पहले से है");
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await page.reload();
  await expect(rows).toHaveCount(3);
});

test("बदलें adds a phone and a site, and कॉल करें dials the phone's digits", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await openEmployer(page, "गुप्ता जी");
  await expect(page.getByRole("link", { name: "कॉल करें" })).toHaveCount(0);
  await page.getByRole("button", { name: "बदलें" }).click();
  const sheet = page.getByRole("dialog", { name: "जानकारी बदलें" });
  await expect(sheet.getByLabel("नाम", { exact: true })).toHaveValue("गुप्ता जी");
  await sheet.getByLabel("फ़ोन नंबर").fill("+91 98765 43210");
  await sheet.getByLabel("साइट").fill("रोहिणी सेक्टर 7");
  await sheet.getByRole("button", { name: "सहेजें" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("link", { name: "कॉल करें" })).toHaveAttribute("href", "tel:+919876543210");
  await expect(page.getByRole("main")).toContainText("रोहिणी सेक्टर 7");
});

test("मिला लिखें opens hand entry for a payment from that employer, and saving it settles the account", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await openEmployer(page, "शर्मा जी");
  await page.getByRole("button", { name: "मिला लिखें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form.getByRole("button", { name: "मिला", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByRole("button", { name: "शर्मा जी", exact: true })).toHaveAttribute("aria-pressed", "true");
  await form.getByLabel("रकम, ₹ में").fill("3700");
  await form.getByRole("button", { name: "आगे" }).click();
  await page.getByRole("button", { name: "सही", exact: true }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole("main")).toContainText("हिसाब पूरा");
});

test("छूटे दिन लिखें opens hand entry with several days switched on", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/board");
  await page.getByRole("button", { name: "छूटे दिन लिखें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form.getByRole("switch", { name: "कई दिन" })).toHaveAttribute("aria-checked", "true");
  await expect(form.getByRole("button", { name: "काम", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("/employers?add=गुप्ता जी opens the add sheet with the name filled, and drops the param", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/employers?add=" + encodeURIComponent("  गुप्ता जी "));
  const sheet = page.getByRole("dialog", { name: "ठेकेदार जोड़ें" });
  await expect(sheet.getByLabel("नाम", { exact: true })).toHaveValue("गुप्ता जी");
  expect(new URL(page.url()).searchParams.has("add")).toBe(false);
});

test("/employers?add= with 100 characters fills the first 60, and an empty value opens the sheet blank", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const long = "ab".repeat(50);
  await page.goto(`/employers?add=${long}`);
  const sheet = page.getByRole("dialog", { name: "ठेकेदार जोड़ें" });
  await expect(sheet.getByLabel("नाम", { exact: true })).toHaveValue(long.slice(0, 60));
  await page.goto("/employers?add=");
  await expect(sheet.getByLabel("नाम", { exact: true })).toHaveValue("");
});

test("a second ?add= with the same name, by in-app navigation, opens the sheet again", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/employers?add=" + encodeURIComponent("गुप्ता जी"));
  const sheet = page.getByRole("dialog", { name: "ठेकेदार जोड़ें" });
  const name = sheet.getByLabel("नाम", { exact: true });
  await expect(name).toHaveValue("गुप्ता जी");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await page.evaluate((to) => (window as unknown as { next: { router: { push: (href: string) => void } } }).next.router.push(to),
    "/employers?add=" + encodeURIComponent("गुप्ता जी"));
  await expect(name).toHaveValue("गुप्ता जी");
});
