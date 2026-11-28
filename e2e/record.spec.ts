import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { freshWorker, openTodayCard, TODAY_CARD } from "./helpers";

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

test("a link that names a sheet opens Home with no sheet, and leaves one entry for it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/?sheet=everything");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("a reload with a sheet open shows Home with no sheet, and Home is in history once", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "सब कुछ" }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "everything");
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("नमस्ते, रमेश");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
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

test("the no-key sheet gives focus back to the mic even when the tap didn't focus it", async ({ page }) => {
  await freshWorker(page, "empty");
  const { elevenlabs } = await (await page.request.get("/api/status")).json();
  test.skip(elevenlabs === true, "this copy has an ElevenLabs key");
  await page.goto("/");
  const mic = page.getByRole("button", { name: "बात करें" });
  // Safari doesn't focus a tapped button. A click event dispatched on the mic does the same.
  await mic.dispatchEvent("click");
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(mic).toBeFocused();
});

test("the no-key sheet's हाथ से जोड़ें swaps it for hand entry, and Back goes to Home", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const { elevenlabs } = await (await page.request.get("/api/status")).json();
  test.skip(elevenlabs === true, "this copy has an ElevenLabs key");
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "हाथ से जोड़ें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "hand");
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("with a key set, the no-key sheet never opens, even from a link that names it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const { elevenlabs } = await (await page.request.get("/api/status")).json();
  test.skip(elevenlabs !== true, "this copy has no ElevenLabs key");
  await page.goto("/?sheet=nokey");
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await page.getByRole("button", { name: "बात करें" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a sheet tapped open before the page has dropped a loaded sheet stays open", async ({ page }) => {
  // The page's timers wait for the clock, so the tap lands before anything the load put off.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  await expect(page).toHaveURL(/[?&]sheet=hand/);
  await page.clock.runFor(1000);
  await expect(page).toHaveURL(/[?&]sheet=hand/);
  await expect(page.getByRole("dialog", { name: "हाथ से जोड़ें" })).toBeVisible();
});

test("a link that names a sheet, tapped at once, leaves history as Home and the new sheet", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await freshWorker(page, "ramesh");
  await page.goto("/?sheet=everything");
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  await expect(page).toHaveURL(/[?&]sheet=hand/);
  await page.clock.runFor(1000);
  await page.clock.resume();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("hand entry gives focus back to हाथ से जोड़ें even when the tap didn't focus it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const add = page.getByRole("button", { name: "हाथ से जोड़ें" });
  // Safari doesn't focus a tapped button. A click event dispatched on the button does the same.
  await add.dispatchEvent("click");
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  await expect(add).toBeFocused();
});

// Today in India, read from the time zone database rather than the app's own date code.
const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

test("tomorrow can't be picked: the date input's max is today's IST date", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  await expect(page.getByLabel("तारीख")).toHaveAttribute("max", todayInIndia());
});

test("a typed amount is checked in place, and आगे stays disabled", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "मिला" }).click();
  const amount = sheet.getByLabel("रकम, ₹ में");
  await amount.fill("15OO");
  await expect(amount).toHaveAccessibleDescription("यह रकम साफ़ नहीं है");
  await expect(amount).toHaveAttribute("aria-invalid", "true");
  await expect(sheet.getByRole("button", { name: "आगे" })).toBeDisabled();
  await expect(sheet.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText("लाल में लिखी बात ठीक कीजिए");
});

test("a preview that fails says why आगे is off, and asks again on its own", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.route((url) => url.pathname === "/api/cards" && url.searchParams.get("preview") === "1", (route) => route.abort(),
    { times: 1 });
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await form.getByRole("button", { name: "शर्मा जी" }).click();
  const preview = form.getByRole("region", { name: "कार्ड ऐसा बनेगा" });
  await expect(preview).toContainText("कार्ड जाँचा नहीं जा सका, इसलिए आगे बंद है।");
  await expect(form.getByRole("button", { name: "आगे" })).toBeDisabled();
  await expect(preview).toContainText(TODAY_CARD);
  await expect(form.getByRole("button", { name: "आगे" })).toBeEnabled();
});

test("a save the record refuses shows its problem, not tap again", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await page.route("**/api/cards/confirm", (route) =>
    route.fulfill({ status: 409, json: { reason: "invalid", problems: [{ code: "duplicate", item: 0, field: "date", seq: 1 }] } }));
  await card.getByRole("button", { name: "सही" }).click();
  await expect(card.getByRole("alert")).toHaveText("इस दिन का काम पहले से लिखा है");
});

test("a cross the server answers as already answered keeps the card on screen and says so", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await page.route("**/api/cards/cross", (route) => route.fulfill({ status: 409, json: { reason: "not_open" } }));
  await card.getByRole("button", { name: "नहीं, गलत है" }).click();
  await expect(card.getByRole("alert")).toHaveText("इस कार्ड का जवाब पहले ही दिया जा चुका है।");
  await expect(card).toBeVisible();
});

test("सही keeps focus while its save is on the way, shows it's busy, and a second tap does nothing", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  let confirms = 0;
  page.on("request", (request) => { if (request.url().endsWith("/api/cards/confirm")) confirms += 1; });
  await page.route("**/api/cards/confirm", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  }, { times: 1 });
  const tick = card.getByRole("button", { name: "सही" });
  await tick.click();
  await expect(tick).toHaveAttribute("aria-busy", "true");
  await expect(tick).toBeDisabled();
  await expect(tick).toBeFocused();
  await expect(card.getByRole("button", { name: "नहीं, गलत है" })).toBeDisabled();
  // aria-disabled leaves the button tappable, so the tap reaches it and the busy ref turns it away.
  await tick.click({ force: true });
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  expect(confirms).toBe(1);
});

// Holds one call to a card route until the test lets it go, so the screen can be checked while the answer is on the way.
async function hold(page: Page, path: string) {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**/api/cards${path}`, async (route) => {
    await held;
    await route.continue();
  }, { times: 1 });
  return () => release();
}

test("Undo on its way shows it, keeps its place and focus, and a second tap sends nothing", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  const undo = saved.getByRole("button", { name: "वापस लें" });
  let undos = 0;
  page.on("request", (request) => { if (request.url().endsWith("/api/cards/undo")) undos += 1; });
  const release = await hold(page, "/undo");
  // A trial click waits for the toast to settle, so Undo's place is measured at rest.
  await undo.click({ trial: true });
  const idle = await undo.boundingBox();
  await undo.click();
  await expect(undo).toHaveAttribute("aria-busy", "true");
  await expect(undo).toHaveCSS("opacity", "0.6");
  await expect(undo).toBeFocused();
  // No close control grows on the saved toast, so Undo stays where it was.
  await expect(saved.getByRole("button", { name: "बंद करें" })).toHaveCount(0);
  expect(await undo.boundingBox()).toEqual(idle);
  await undo.click({ force: true });
  release();
  await expect(page.getByText("वापस ले लिया")).toBeVisible();
  expect(undos).toBe(1);
});

const failedUndo = [
  { lang: "hi", as: "ramesh", saved: "सहेज लिया", undo: "वापस लें", failed: "वापस नहीं लिया गया। फिर से दबाइए।", close: "बंद करें" },
  { lang: "en", as: "selvi", saved: "Saved", undo: "Undo", failed: "Not undone. Tap again.", close: "Close" },
] as const;

for (const c of failedUndo) {
  test(`a failed Undo is announced, can be reached by keyboard and screen reader, and passes axe (${c.lang})`, async ({ page }) => {
    await freshWorker(page, c.as);
    await page.goto("/");
    if (c.as === "ramesh") {
      const { card } = await openTodayCard(page);
      await card.getByRole("button", { name: "सही" }).click();
    } else {
      await page.getByRole("button", { name: "Add by hand" }).click();
      const form = page.getByRole("dialog", { name: "Add by hand" });
      await form.getByRole("button", { name: "Swiggy" }).click();
      await form.getByRole("button", { name: "Next" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Right" }).click();
    }
    await page.route("**/api/cards/undo", (route) => route.fulfill({ status: 503, json: {} }), { times: 1 });
    await page.getByRole("dialog", { name: c.saved }).getByRole("button", { name: c.undo }).click();
    const viewport = page.locator('[data-slot="toast-viewport"]');
    const failed = viewport.locator('[data-slot="toast"]').filter({ hasText: c.failed });
    await expect(failed).toBeVisible();
    // axe takes any visible dialog for an open modal and then lets hidden focus pass, so it runs once the saved toast
    // has left.
    await expect(viewport.locator('[data-slot="toast"]')).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page }).include('[data-slot="toast-viewport"]').analyze();
    const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
    // Announced: the toast sits in the toasts' polite live region, and nothing hides it from a screen reader.
    await expect(viewport).toHaveAttribute("aria-live", "polite");
    await expect(failed).not.toHaveAttribute("aria-hidden", "true");
    // Reached: F6 moves focus to the toasts, and Tab goes on through the toast to Undo and then the close control.
    await page.keyboard.press("F6");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(failed.getByRole("button", { name: c.undo })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(failed.getByRole("button", { name: c.close })).toBeFocused();
  });
}

test("✗ says what's happening while its answer is on the way", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  const release = await hold(page, "/cross");
  await card.getByRole("button", { name: "नहीं, गलत है" }).click();
  await expect(card.getByRole("status").filter({ hasText: "कार्ड हटा रहा हूँ…" })).toBeVisible();
  release();
  await expect(card).toBeHidden();
});

test("under reduced motion the form under the card takes the card's height at once, leaving no band", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await openTodayCard(page);
  const under = page.locator('[data-slot="drawer-popup"][data-nested-drawer-open]');
  const top = page.locator('[data-slot="drawer-popup"]:not([data-nested-drawer-open])');
  await expect(under).toHaveCount(1);
  // Only opacity transitions, so the height changes at once.
  expect(await under.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("opacity");
  // The form's box starts where the card's does, so none of it shows above the card.
  await expect.poll(async () => {
    const [a, b] = [await under.boundingBox(), await top.boundingBox()];
    return a && b ? Math.round(b.y - a.y) : Number.NaN;
  }).toBe(0);
});

test("hand entry saves and Undo takes it back", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await form.getByRole("button", { name: "शर्मा जी" }).click();
  await expect(form.getByLabel("तारीख")).toHaveValue(todayInIndia());
  await form.getByRole("button", { name: "पूरा दिन" }).click();
  await expect(form.getByLabel("दिहाड़ी, ₹ में")).toHaveValue("700");
  const text = "आज शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा। लिख दूँ?";
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText(text);
  await form.getByRole("button", { name: "आगे" }).click();
  const card = page.getByRole("dialog", { name: text });
  await expect(card).toContainText(text);
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  await expect(saved).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹4,400 बाकी");
  await saved.getByRole("button", { name: "वापस लें" }).click();
  await expect(page.getByText("वापस ले लिया")).toBeVisible();
  await expect(card.getByRole("button", { name: "सही" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  // Focus goes back to what opened hand entry, the sheet the card first opened over.
  await expect(page.getByRole("button", { name: "हाथ से जोड़ें" })).toBeFocused();
  await expect(page.getByText("बोर्ड: 84 / 90 दिन, 6 बाकी")).toBeVisible();
  await expect(page.getByRole("article", { name: "शर्मा जी" })).toContainText("₹3,700 बाकी");
  await expect(page.getByText("एक कार्ड आपके ✓ का इंतज़ार कर रहा है")).toBeVisible();
});

test("Undo, then बदलें, leaves focus inside the form, never behind it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  await page.getByRole("dialog", { name: "सहेज लिया" }).getByRole("button", { name: "वापस लें" }).click();
  await card.getByRole("button", { name: "बदलें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form.getByRole("button", { name: "शर्मा जी" })).toHaveAttribute("aria-pressed", "true");
  await expect(card).toBeHidden();
  await expect.poll(() => form.evaluate((sheet) => sheet.contains(document.activeElement))).toBe(true);
});

test("a failed save keeps the card on screen, says so, and the next tap saves", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await page.route("**/api/cards/confirm", (route) => route.abort(), { times: 1 });
  const tick = card.getByRole("button", { name: "सही" });
  await tick.click();
  await expect(card.getByRole("alert")).toHaveText("सहेजा नहीं गया। फिर से दबाइए।");
  await expect(card).toBeVisible();
  await tick.click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
});

test("a card the record moved past is made again, says so when it changed, and the tick saves the new one", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  // The card made again carries a new hash, as when the record moved past it, and the tick after it sends the
  // server's own hash back.
  let hash = "";
  await page.route("**/api/cards/confirm", (route) =>
    route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), hash }) }), { times: 1 });
  await page.route("**/api/cards/reopen", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    hash = body.card.hash;
    await route.fulfill({ response, json: { ...body, card: { ...body.card, hash: `${hash}-new` } } });
  }, { times: 1 });
  // The answer the server gives when the card on screen is no longer the one it holds.
  await page.route("**/api/cards/confirm", (route) => route.fulfill({ status: 409, json: { reason: "stale" } }), { times: 1 });
  await card.getByRole("button", { name: "सही" }).click();
  await expect(card.getByText("रिकॉर्ड बदल गया था, इसलिए कार्ड फिर से बना है। देखकर फिर से सही दबाइए।")).toBeVisible();
  await card.getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
});

test("a card whose reading aloud fails says so, so the worker reads it instead", async ({ page }) => {
  await page.addInitScript(() => {
    // A voice for the card's language, and a speech engine that fails each time it is asked to speak.
    speechSynthesis.getVoices = () => [{ lang: "hi-IN" } as SpeechSynthesisVoice];
    speechSynthesis.speak = (utterance) => {
      setTimeout(() => utterance.onerror?.({ error: "synthesis-failed" } as SpeechSynthesisErrorEvent), 0);
    };
  });
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await expect(card.getByRole("status").filter({ hasText: "आवाज़ नहीं चली। कार्ड पढ़कर जाँच लीजिए।" })).toBeVisible();
});

test("an Undo the server refuses says it can't be undone now, with nothing to tap again", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  // The refusal a late Undo gets once the server's window has passed.
  await page.route("**/api/cards/undo", (route) => route.fulfill({ status: 409, json: { reason: "too_late" } }));
  await saved.getByRole("button", { name: "वापस लें" }).click();
  // An error toast is announced through Base UI's alert copy of it.
  await expect(page.getByRole("alert").filter({ hasText: "अब वापस नहीं लिया जा सकता।" })).toBeAttached();
  await expect(page.locator("[data-slot=toast-action]")).toHaveCount(0);
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
});

test("an Undo refused because the day was saved again says so, and nothing is undone", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  const saved = page.getByRole("dialog", { name: "सहेज लिया" });
  await page.route("**/api/cards/undo", (route) =>
    route.fulfill({ status: 409, json: { reason: "day_taken", problems: [{ code: "duplicate", field: "date", seq: 1 }] } }));
  await saved.getByRole("button", { name: "वापस लें" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "वापस नहीं लिया: यह दिन फिर से लिखा जा चुका है।" })).toBeAttached();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
});

test("a double tap on सही saves once", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  const confirms: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/api/cards/confirm") confirms.push(request.url());
  });
  // Two taps in one go, quicker than any render between them.
  await card.getByRole("button", { name: "सही" }).evaluate((tick: HTMLElement) => {
    tick.click();
    tick.click();
  });
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
  expect(confirms).toHaveLength(1);
});

test("Back from the card shows the filled form, and Back from the form leaves the card waiting on Home", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { form, card } = await openTodayCard(page);
  // The card's drawer nests in the form's, so the form takes Base UI's nested-drawer state under it.
  await expect(form).toHaveAttribute("data-nested-drawer-open");
  await page.goBack();
  await expect(card).toBeHidden();
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "hand");
  await expect(form.getByRole("button", { name: "शर्मा जी" })).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText(TODAY_CARD);
  await page.goBack();
  await expect(form).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await expect(page.getByText("एक कार्ड आपके ✓ का इंतज़ार कर रहा है")).toBeVisible();
});

test("a save closes the card and the form in one step back, and Back then leaves Home", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { form, card } = await openTodayCard(page);
  await card.getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(card).toBeHidden();
  await expect(form).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("the cross goes back to the filled form under क्या गलत है?", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { card } = await openTodayCard(page);
  await card.getByRole("button", { name: "नहीं, गलत है" }).click();
  await expect(card).toBeHidden();
  const wrong = page.getByRole("dialog", { name: "क्या गलत है?" });
  await expect(wrong.getByRole("button", { name: "शर्मा जी" })).toHaveAttribute("aria-pressed", "true");
  await expect(wrong.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText(TODAY_CARD);
});

test("बदलें, a new rate and a save leave the old card off Home's banner", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { form, card } = await openTodayCard(page);
  await card.getByRole("button", { name: "बदलें" }).click();
  await expect(card).toBeHidden();
  await form.getByLabel("दिहाड़ी, ₹ में").fill("800");
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText("₹800");
  await form.getByRole("button", { name: "आगे" }).click();
  await page.getByRole("dialog", { name: /₹800/ }).getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
  await expect(page.getByText("एक कार्ड आपके ✓ का इंतज़ार कर रहा है")).toBeHidden();
});

test("बदलें, Back to Home, then आगे from hand entry leaves exactly one card waiting", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const { form, card } = await openTodayCard(page);
  await card.getByRole("button", { name: "बदलें" }).click();
  await expect(card).toBeHidden();
  await page.goBack();
  await expect(form).toBeHidden();
  await expect(page.getByText("एक कार्ड आपके ✓ का इंतज़ार कर रहा है")).toBeVisible();
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  await form.getByLabel("दिहाड़ी, ₹ में").fill("800");
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText("₹800");
  await form.getByRole("button", { name: "आगे" }).click();
  await expect(page.getByRole("dialog", { name: /₹800/ })).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(page.getByText("एक कार्ड आपके ✓ का इंतज़ार कर रहा है")).toBeVisible();
});

test("a waiting card the record now refuses is cleared by one tap, which says why, and the next tap opens the next card", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const making = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/cards" && !url.searchParams.has("preview");
  });
  // The older card waits for today at शर्मा जी's, then a newer one for a new employer, then a save takes today.
  await leaveTodayCardWaiting(page);
  const { employer } = (await (await making).json()).card.draft.input.items[0];
  const made = async (item: object) => {
    const response = await page.request.post("/api/cards", { data: { items: [item] } });
    expect(response.status()).toBe(200);
    return (await response.json()).card as { id: string; hash: string };
  };
  await made({ kind: "work", employer: { newName: "वर्मा जी" }, date: todayInIndia(), rate: 600 });
  const taking = await made({ kind: "work", employer, date: todayInIndia(), rate: 650 });
  expect((await page.request.post("/api/cards/confirm", { data: { cardId: taking.id, hash: taking.hash } })).status()).toBe(200);
  await page.reload();
  await page.getByRole("button", { name: /कार्ड आपके ✓ का इंतज़ार कर रहे हैं/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "इस दिन का काम पहले से लिखा है" })).toBeVisible();
  const banner = page.getByRole("button", { name: "एक कार्ड आपके ✓ का इंतज़ार कर रहा है" });
  await banner.click();
  await expect(page.getByRole("dialog", { name: /वर्मा जी/ })).toBeVisible();
});

// Makes a card and leaves it waiting: Back from the card, then Back from the form.
async function leaveTodayCardWaiting(page: Page) {
  await openTodayCard(page);
  await page.goBack();
  await page.goBack();
  const banner = page.getByRole("button", { name: "एक कार्ड आपके ✓ का इंतज़ार कर रहा है" });
  await expect(banner).toBeVisible();
  return banner;
}

test("Home's banner opens the waiting card, and its tick saves it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const banner = await leaveTodayCardWaiting(page);
  await banner.click();
  await page.getByRole("dialog", { name: TODAY_CARD }).getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
  await expect(banner).toBeHidden();
});

test("बदलें on the banner's card opens hand entry filled from it, and the changed card replaces it", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const banner = await leaveTodayCardWaiting(page);
  await banner.click();
  await page.getByRole("dialog", { name: TODAY_CARD }).getByRole("button", { name: "बदलें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await expect(form.getByRole("button", { name: "शर्मा जी" })).toHaveAttribute("aria-pressed", "true");
  await form.getByLabel("दिहाड़ी, ₹ में").fill("800");
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText("₹800");
  await form.getByRole("button", { name: "आगे" }).click();
  await page.getByRole("dialog", { name: /₹800/ }).getByRole("button", { name: "सही" }).click();
  await expect(page.getByRole("dialog", { name: "सहेज लिया" })).toBeVisible();
  await expect(page.getByText("बोर्ड: 85 / 90 दिन, 5 बाकी")).toBeVisible();
  await expect(banner).toBeHidden();
});

test("the cross on the banner's card opens hand entry under क्या गलत है?, and the card stops waiting", async ({ page }) => {
  await freshWorker(page, "ramesh");
  await page.goto("/");
  const banner = await leaveTodayCardWaiting(page);
  await banner.click();
  await page.getByRole("dialog", { name: TODAY_CARD }).getByRole("button", { name: "नहीं, गलत है" }).click();
  const wrong = page.getByRole("dialog", { name: "क्या गलत है?" });
  await expect(wrong.getByRole("button", { name: "शर्मा जी" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(wrong).toBeHidden();
  await expect(banner).toBeHidden();
  await expect(page.getByText("बोर्ड: 84 / 90 दिन, 6 बाकी")).toBeVisible();
});

// Android's Back reaches an open sheet as a close request on Base UI's CloseWatcher, not as a history step. The
// CloseWatcher API, which TypeScript 5.9's DOM types don't declare yet:
type Watcher = { requestClose: () => void };
type Watched = { CloseWatcher: new (options?: object) => Watcher; closeWatchers: Watcher[] };

test("Android's Back on the card lands on the form, and history holds no extra step", async ({ page }) => {
  // Keep each CloseWatcher the page makes, so the test can send the close request a hardware Back sends.
  await page.addInitScript(() => {
    const w = window as unknown as Watched;
    const Native = w.CloseWatcher;
    const made: Watcher[] = [];
    w.closeWatchers = made;
    w.CloseWatcher = class extends Native {
      constructor(options?: object) {
        super(options);
        made.push(this);
      }
    };
  });
  await freshWorker(page, "ramesh");
  await page.goto("/");
  // Base UI makes the watcher only on Android, which this project's Pixel 7 is.
  expect(await page.evaluate(() => navigator.userAgent.includes("Android"))).toBe(true);
  const { form, card } = await openTodayCard(page);
  // The newest watcher is the card's: Base UI gives one only to the topmost sheet.
  await page.evaluate(() => {
    const watcher = (window as unknown as Watched).closeWatchers.at(-1);
    if (!watcher) throw new Error("Base UI made no CloseWatcher for the card");
    watcher.requestClose();
  });
  await expect(card).toBeHidden();
  await expect(form).toBeVisible();
  await expect(page).toHaveURL((url) => url.searchParams.get("sheet") === "hand");
  await page.goBack();
  await expect(form).toBeHidden();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.searchParams.has("sheet"));
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

test("a screen that fails to open says so, logs why, and Try again asks the server again", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const logged: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") logged.push(message.text());
  });
  await page.goto("/test/throw");
  const screen = page.locator(".dm-screen");
  await expect(screen.getByRole("heading", { name: "यह स्क्रीन नहीं खुल पाई।" })).toBeVisible();
  await expect.poll(() => logged.some((line) => line.includes("This test page always fails."))).toBe(true);
  const asked = page.waitForRequest((request) => new URL(request.url()).pathname === "/test/throw");
  await screen.getByRole("button", { name: "फिर से कोशिश करें" }).click();
  await asked;
  await expect(screen.getByRole("heading", { name: "यह स्क्रीन नहीं खुल पाई।" })).toBeVisible();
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
