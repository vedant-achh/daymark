import { expect, test } from "@playwright/test";
import { freshWorker } from "./helpers";

// Two runs: with ELEVENLABS_API_KEY empty, and with it set to the canary string below (Playwright's web server inherits it).
const CANARY = "canary-not-a-key-7f3a";
const key = process.env.ELEVENLABS_API_KEY ?? "";
const post = (page: import("@playwright/test").Page, path: string, data: object) => page.request.post(path, { data });

test.describe("with no key", () => {
  test.skip(key !== "", "runs only with no key");

  test("without a signed cookie the session route answers 401 session", async ({ playwright, baseURL }) => {
    const anonymous = await playwright.request.newContext({ baseURL });
    const response = await anonymous.post("/api/agent/session", { data: { mode: "chat" } });
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ reason: "session" });
    await anonymous.dispose();
  });

  test("with no key it answers 503 key_not_set", async ({ page }) => {
    await freshWorker(page, "ramesh");
    const response = await post(page, "/api/agent/session", { mode: "chat" });
    expect(response.status()).toBe(503);
    expect(await response.json()).toEqual({ reason: "key_not_set" });
  });
});

test.describe("with the canary key", () => {
  test.skip(key !== CANARY, "runs only with the canary key");

  test("a fresh worker gets 403 no_consent", async ({ page }) => {
    await freshWorker(page, "ramesh");
    const response = await post(page, "/api/agent/session", { mode: "voice" });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ reason: "no_consent" });
    expect(response.headers()["cache-control"]).toBe("no-store");
  });

  test("after POST /api/test/consent the route gets past consent", async ({ page }) => {
    await freshWorker(page, "ramesh");
    expect((await post(page, "/api/test/consent", {})).status()).toBe(200);
    const response = await post(page, "/api/agent/session", { mode: "chat" });
    const body = await response.json();
    expect(body.reason).not.toBe("no_consent");
    expect(typeof body.reason).toBe("string"); // the canary fails at ElevenLabs
  });

  test("no response body holds the key (S8)", async ({ page }) => {
    await freshWorker(page, "ramesh");
    const bodies: string[] = [];
    bodies.push(await (await page.request.get("/")).text());
    bodies.push(await (await page.request.get("/api/status")).text());
    bodies.push(await (await post(page, "/api/test/consent", {})).text());
    bodies.push(await (await post(page, "/api/agent/session", { mode: "chat" })).text());
    bodies.push(await (await post(page, "/api/agent/session", { mode: "voice" })).text());
    bodies.push(await (await post(page, "/api/cards", { items: [] })).text());
    for (const body of bodies) expect(body).not.toContain(CANARY);
  });

  test("a card naming a conversation this worker never minted is refused", async ({ page }) => {
    await freshWorker(page, "ramesh");
    const response = await post(page, "/api/cards", { items: [], conversationId: "conv_not_minted", transcript: "x" });
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({ reason: "conversation_id_invalid" });
  });
});
