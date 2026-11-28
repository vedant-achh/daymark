import { expect, type Page } from "@playwright/test";

// Makes a fresh worker from the seed and sets its cookie on the page, so no two tests share a record. A state moves
// the worker there after the seed.
export async function freshWorker(page: Page, as: "ramesh" | "selvi" | "empty", pack?: "missing",
  state?: "DL" | "BR" | "MH" | "KA" | "UP" | "TN") {
  const response = await page.request.post("/api/test/worker", { data: { as, pack, state } });
  expect(response.status()).toBe(200);
}

// The card for a full day today at शर्मा जी's, at the rate Ramesh had last time. The seed leaves today free.
export const TODAY_CARD = "आज शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा। लिख दूँ?";

// Fills hand entry for that day from the dock and opens its card, over the form.
export async function openTodayCard(page: Page) {
  await page.getByRole("button", { name: "हाथ से जोड़ें" }).click();
  const form = page.getByRole("dialog", { name: "हाथ से जोड़ें" });
  await form.getByRole("button", { name: "शर्मा जी" }).click();
  await expect(form.getByRole("region", { name: "कार्ड ऐसा बनेगा" })).toContainText(TODAY_CARD);
  await form.getByRole("button", { name: "आगे" }).click();
  const card = page.getByRole("dialog", { name: TODAY_CARD });
  await expect(card.getByRole("button", { name: "सही" })).toBeVisible();
  return { form, card };
}
