import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { freshWorker, openTodayCard } from "./helpers";

// Dates as the seed and the Log count them, from the time zone database rather than the app's own date code.
const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
const hindiDate = (date: string) =>
  new Intl.DateTimeFormat("hi-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(`${date}T00:00:00Z`));

const FIX_CARD = "पहले: आज शर्मा जी के यहाँ पूरा दिन, ₹700। अब: आज शर्मा जी के यहाँ आधा दिन, ₹700। बदल दूँ?";

// Saves a full day today at शर्मा जी's from Home, as hand entry does, then opens the Log.
async function saveTodayThenOpenLog(page: Page) {
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await page.goto("/log");
}

// Today's row for that day, still in effect: the one without a fix or removal label.
// Rows sit under their date's heading and no longer repeat the date, so today's rows are the list labelled by today's date.
const todayInEffect = (page: Page, part: string) =>
  page.locator(`ul[aria-labelledby="day-${todayInIndia()}"] > li`).filter({ hasText: part }).filter({ hasNotText: "सुधारा" }).filter({ hasNotText: "हटाया" });

// Opens today's row, then सुधारें, आधा दिन and आगे, and saves the fix's card.
async function fixTodayToHalf(page: Page) {
  await todayInEffect(page, "पूरा दिन").getByRole("link").click();
  const entry = page.getByRole("dialog", { name: "आज शर्मा जी के यहाँ पूरा दिन, ₹700" });
  await entry.getByRole("button", { name: "सुधारें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await form.getByRole("button", { name: "आधा दिन" }).click();
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText(FIX_CARD);
  await form.getByRole("button", { name: "आगे" }).click();
  const card = page.getByRole("dialog", { name: FIX_CARD });
  await expect(card).toContainText(FIX_CARD);
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  await expect(saved).toBeVisible();
  return { saved, card };
}

test("Log filters and labels", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/log");
  const rows = page.getByRole("listitem");
  await page.getByRole("link", { name: "शर्मा जी", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/log" && url.searchParams.has("employer"));
  await expect(rows.filter({ hasNotText: "शर्मा जी" })).toHaveCount(0);
  await expect(rows).not.toHaveCount(0);
  // The seed saves the Monday three weeks back 12 days after its date.
  const late = rows.filter({ hasText: "देर से लिखा" });
  await expect(late).toHaveCount(1);
  await expect(late).toContainText(hindiDate(addDays(mondayOf(todayInIndia()), -21)));
  // The pressed chip again clears the filter.
  await page.getByRole("link", { name: "शर्मा जी", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/log" && !url.searchParams.has("employer"));
  const removed = rows.filter({ hasText: "हटाया" });
  await expect(removed).toHaveCount(1);
  await expect(removed).toContainText("गलती से लिखा");
  await expect(removed).toContainText("विकास जी");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical" || v.id === "region");
  expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
});

test("kind tabs, the month and search narrow the Log, and the address keeps them", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/log");
  const rows = page.getByRole("listitem");
  await page.getByRole("link", { name: "मिला", exact: true }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("kind") === "payment");
  await expect(rows.filter({ hasNotText: "से मिले" })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "नाम या बात से खोजें" }).fill("विकास");
  await page.getByRole("button", { name: "दिखाएँ" }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === "विकास" && url.searchParams.get("kind") === "payment");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("विकास जी");
  const month = todayInIndia().slice(0, 7);
  await page.goto("/log");
  await page.getByRole("combobox", { name: "महीना" }).selectOption(month);
  await page.getByRole("button", { name: "दिखाएँ" }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("month") === month);
  const monthName = new Intl.DateTimeFormat("hi-IN", { month: "long", timeZone: "UTC" }).format(Date.parse(`${month}-01T00:00:00Z`));
  await expect(page.getByRole("heading", { level: 2 }).filter({ hasNotText: monthName })).toHaveCount(0);
  // A filter the worker doesn't have counts for nothing.
  await page.goto("/log?employer=nobody&kind=fix&month=1999-01&q=%E2%80%AEx");
  await expect(page.getByRole("link", { name: "सब", exact: true })).toHaveAttribute("aria-current", "true");
  await expect(rows).not.toHaveCount(0);
});

test("an entry's own address opens its sheet, and Back leaves the plain Log", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/log");
  const href = await page.getByRole("listitem").first().getByRole("link").getAttribute("href");
  expect(href).toMatch(/[?&]entry=\d+/);
  await page.goto(href ?? "");
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("रसीद कोड");
  await expect(sheet).toContainText("डेमो");
  await expect(page).toHaveURL((url) => url.search === new URL(href ?? "", url).search);
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/log" && url.search === "");
  await page.reload();
  await expect(page.getByRole("listitem").first()).toBeVisible();
  await expect(sheet).toBeHidden();
});

test("a reload while an entry is open opens it again, beside the filters", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/log");
  await page.getByRole("link", { name: "शर्मा जी", exact: true }).click();
  await expect(page).toHaveURL((url) => url.searchParams.has("employer"));
  const employer = new URL(page.url()).searchParams.get("employer");
  await page.getByRole("listitem").first().getByRole("link").click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const title = await sheet.getByRole("heading").first().innerText();
  await expect(page).toHaveURL((url) => url.searchParams.get("employer") === employer && /^\d+$/.test(url.searchParams.get("entry") ?? ""));
  const opened = page.url();
  await page.reload();
  await expect(page.getByRole("dialog", { name: title })).toBeVisible();
  expect(page.url()).toBe(opened);
  // Closing it steps back to the Log it opened over, with the filter still on.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL((url) => url.searchParams.get("employer") === employer && !url.searchParams.has("entry"));
  await page.goBack();
  await expect(page).toHaveURL((url) => url.pathname === "/log" && url.search === "");
});

test("fixing from the entry sheet", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await saveTodayThenOpenLog(page);
  await fixTodayToHalf(page);
  const old = page.getByRole("listitem").filter({ hasText: "सुधारा" });
  await expect(old).toHaveCount(1);
  await expect(old.getByText("पूरा दिन")).toHaveCSS("text-decoration-line", "line-through");
  await expect(todayInEffect(page, "आधा दिन")).toHaveCount(1);
  await page.goto("/");
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹4,050 बाकी");
});

test("back closes the entry sheet first", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/log");
  await page.getByRole("listitem").first().getByRole("link").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL((url) => url.searchParams.has("entry"));
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/log" && url.search === "");
  await expect(page.getByRole("listitem").first()).toBeVisible();
});

test("undo after a fix", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await saveTodayThenOpenLog(page);
  const { saved, card } = await fixTodayToHalf(page);
  await saved.getByRole("button", { name: "वापस लें" }).click();
  await expect(page.getByText("वापस ले लिया")).toBeVisible();
  await expect(card.getByRole("button", { name: "सही" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(todayInEffect(page, "पूरा दिन")).toHaveCount(1);
  await page.goto("/");
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹4,400 बाकी");
});

test("undo after a removal", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await saveTodayThenOpenLog(page);
  await todayInEffect(page, "पूरा दिन").getByRole("link").click();
  const entry = page.getByRole("dialog", { name: "आज शर्मा जी के यहाँ पूरा दिन, ₹700" });
  await entry.getByRole("button", { name: "हटाएँ" }).click();
  await entry.getByRole("button", { name: "दो बार लिखा" }).click();
  const card = page.getByRole("dialog", { name: "आज शर्मा जी के यहाँ पूरा दिन, ₹700। कारण: दो बार लिखा। हटा दूँ?" });
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  await expect(saved).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "हटाया: दो बार लिखा" })).toHaveCount(1);
  await saved.getByRole("button", { name: "वापस लें" }).click();
  await expect(page.getByText("वापस ले लिया")).toBeVisible();
  await expect(card.getByRole("button", { name: "सही" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(todayInEffect(page, "पूरा दिन")).toHaveCount(1);
  await page.goto("/");
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹4,400 बाकी");
});

test("an empty worker's Log says how to start", async ({ page }) => {
  await freshWorker(page, "empty");
  const { elevenlabs } = await (await page.request.get("/api/status")).json();
  await page.goto("/log");
  await expect(page.getByText(elevenlabs
    ? "अभी कुछ नहीं लिखा। माइक दबाकर बोलिए: “आज शर्मा जी के यहाँ पूरा दिन, 700।”"
    : "अभी कुछ नहीं लिखा। हाथ से जोड़ें दबाकर पहला दिन लिखिए।")).toBeVisible();
  const text = await page.locator("body").innerText();
  expect(text).not.toContain("NaN");
  expect(text).not.toContain("undefined");
});
