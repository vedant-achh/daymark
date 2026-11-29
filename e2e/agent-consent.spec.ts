import { expect, test } from "@playwright/test";
import { freshWorker } from "./helpers";

// Needs Task 4's real session route and the canary-key run (ELEVENLABS_API_KEY set to a canary string), so it runs once
// Task 4 is merged. With consent off the route answers 403 no_consent and nothing is minted.
test("with consent off, Talk opens /privacy and no token is minted", async ({ page }) => {
  await freshWorker(page, "ramesh");
  const elevenlabs: string[] = [];
  page.on("request", (request) => {
    if (/^https?:\/\/[^/]*(elevenlabs\.io|livekit)/.test(request.url())) elevenlabs.push(request.url());
  });
  page.on("websocket", (socket) => elevenlabs.push(socket.url()));
  let prompted = false;
  await page.addInitScript(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (constraints) => {
      (window as unknown as { __mic?: boolean }).__mic = true;
      return ask(constraints);
    };
  });
  await page.goto("/");
  const answered = page.waitForResponse((response) => response.url().endsWith("/api/agent/session"));
  await page.getByRole("button", { name: "बात करें" }).click();
  const response = await answered;
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual({ reason: "no_consent" });
  await expect(page).toHaveURL(/\/privacy$/);
  prompted = await page.evaluate(() => Boolean((window as unknown as { __mic?: boolean }).__mic));
  expect(prompted).toBe(false);
  expect(elevenlabs).toEqual([]);
});

