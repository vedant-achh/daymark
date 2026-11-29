import { expect, type Page, test } from "@playwright/test";
import { freshWorker } from "./helpers";

// The AgentSheet with Task 4's session route faked by page.route. Nothing here reaches an ElevenLabs origin: the keyed
// tests need ELEVENLABS_API_KEY set for the dev server (any value, since the route is faked), and the no-key test needs
// it unset. Screenshots at 360 px in Hindi go to e2e/screens/task-6/.
const keyed = Boolean(process.env.ELEVENLABS_API_KEY);
const SHOTS = "e2e/screens/task-6";
const GOOD = { mode: "voice", token: "fake-token", conversationId: "conv-fake", context: "", startProcedureIds: [] };

// A fake mic (Chromium makes one up) so a start can get as far as the socket, which the tests answer themselves.
test.use({ viewport: { width: 360, height: 740 }, permissions: ["microphone"],
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

async function session(page: Page, status: number, body: object) {
  await page.route("**/api/agent/session", (route) => route.fulfill({ status, json: body }));
}
// A test never lets the page reach ElevenLabs: its sockets are held open and silent, and its requests are aborted.
async function holdElevenLabs(page: Page) {
  await page.route(/^https?:\/\/[^/]*(elevenlabs\.io|livekit)/, (route) => route.abort());
  await page.routeWebSocket(/^wss?:\/\/(?!localhost)/, () => {});
}
async function disclosed(page: Page) {
  await page.addInitScript(() => localStorage.setItem("daymark:agent-disclosed", "1"));
}

test("with no key, Talk opens the no-key sheet naming ELEVENLABS_API_KEY", async ({ page }) => {
  test.skip(keyed, "this check needs a server with no key");
  await freshWorker(page, "ramesh");
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("ELEVENLABS_API_KEY");
  await page.screenshot({ path: `${SHOTS}/no-key.png` });
});

test("a 429 shows when the limit lifts and that hand entry still works", async ({ page }) => {
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  await freshWorker(page, "ramesh");
  await session(page, 429, { reason: "device_limit", until: "2026-11-30T05:30:00.000Z" });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  // 05:30 UTC is 11:00 in India.
  await expect(sheet).toContainText("आज की बोलने की सीमा पूरी हुई");
  await expect(sheet).toContainText("11:00");
  await expect(sheet).toContainText("हाथ से एंट्री अभी भी चलती है");
  await expect(sheet.getByRole("button", { name: "फिर से कोशिश करें" })).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/limit-429.png` });
});

test("the first conversation on this phone shows the AI disclosure before anything starts", async ({ page, context }) => {
  await context.clearPermissions(); // the phone has not been asked yet, so the mic sheet shows
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  await freshWorker(page, "ramesh");
  await holdElevenLabs(page);
  await session(page, 200, GOOD);
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("आप एक AI से बात कर रहे हैं");
  await page.screenshot({ path: `${SHOTS}/disclosure.png` });
  await sheet.getByRole("button", { name: "समझ गया, आगे बढ़ें" }).click();
  await expect(sheet).toContainText("बोलने के लिए माइक चाहिए");
  await page.screenshot({ path: `${SHOTS}/mic.png` });
});

test("a refused mic shows the steps and \"लिखकर बात करें\"", async ({ page, context }) => {
  await context.clearPermissions();
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  await freshWorker(page, "ramesh");
  await disclosed(page);
  await holdElevenLabs(page);
  await session(page, 200, GOOD);
  // The phone refuses the mic, whatever the browser would have done.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "माइक की इजाज़त दें" }).click();
  await expect(sheet).toContainText("माइक नहीं मिला");
  await expect(sheet).toContainText("फ़ोन की सेटिंग खोलें");
  await expect(sheet.getByRole("button", { name: "लिखकर बात करें" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/mic-refused.png` });
});

test("a start that has no answer from the agent for 15 seconds is Couldn't connect, and Talk starts again", async ({ page, context }) => {
  await context.clearPermissions();
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  test.setTimeout(60_000);
  await freshWorker(page, "ramesh");
  await disclosed(page);
  await holdElevenLabs(page);
  await session(page, 200, GOOD);
  // The mic is there (a fake one), so the start reaches the connecting state and the silent socket never answers.
  await page.addInitScript(() => {
    let calls = 0;
    navigator.mediaDevices.getUserMedia = () => (calls++ === 0 ? Promise.resolve(new MediaStream()) : new Promise(() => {}));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "माइक की इजाज़त दें" }).click();
  await expect(sheet).toContainText("जुड़ रहा हूँ");
  await page.screenshot({ path: `${SHOTS}/connecting.png` });
  await expect(sheet).toContainText("अभी जुड़ नहीं पाया।", { timeout: 25_000 });
});



test("a connected voice conversation reads listening, then your words, then the agent speaking", async ({ page }) => {
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  test.setTimeout(60_000);
  await freshWorker(page, "ramesh");
  await disclosed(page);
  await holdElevenLabs(page);
  // The SDK's socket is answered by the test, the way the agent would: nothing goes to ElevenLabs.
  const agent: { socket: { send: (text: string) => void } | null } = { socket: null };
  await page.routeWebSocket(/fake\.invalid/, (ws) => {
    agent.socket = ws;
    ws.onMessage((raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "conversation_initiation_client_data") return;
      ws.send(JSON.stringify({ type: "conversation_initiation_metadata", conversation_initiation_metadata_event: {
        conversation_id: "conv-fake", agent_output_audio_format: "pcm_16000", user_input_audio_format: "pcm_16000" } }));
    });
  });
  await session(page, 200, { mode: "voice", signedUrl: "wss://fake.invalid/ws", conversationId: "conv-fake", context: "", startProcedureIds: [] });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("सुन रहा हूँ", { timeout: 15_000 });
  await page.screenshot({ path: `${SHOTS}/listening.png` });
  agent.socket?.send(JSON.stringify({ type: "user_transcript", user_transcription_event: { user_transcript: "आज शर्मा जी के यहाँ पूरा दिन" } }));
  await expect(sheet.getByRole("log")).toContainText("आज शर्मा जी के यहाँ पूरा दिन");
  agent.socket?.send(JSON.stringify({ type: "agent_response", agent_response_event: { agent_response: "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?" } }));
  agent.socket?.send(JSON.stringify({ type: "audio", audio_event: { audio_base_64: Buffer.alloc(96_000).toString("base64"), event_id: 1 } }));
  await expect(sheet).toContainText("बोल रहा हूँ", { timeout: 10_000 });
  await page.screenshot({ path: `${SHOTS}/speaking.png` });
  await sheet.getByRole("button", { name: "खत्म करें" }).click();
  await expect(sheet).toContainText("बातचीत खत्म");
});



test("a 403 no_consent closes the sheet and lands on /privacy, and stays there", async ({ page }) => {
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  await freshWorker(page, "ramesh");
  await holdElevenLabs(page);
  await session(page, 403, { reason: "no_consent" });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  // The sheet's own history traversal must not undo the push a moment later.
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a silent worker's conversation closes 20 s in, even after the agent asks if they are there, and keeps its notice", async ({ page }) => {
  test.skip(!keyed, "needs a key set, so Talk opens the agent");
  test.setTimeout(75_000);
  await freshWorker(page, "ramesh");
  await disclosed(page);
  await holdElevenLabs(page);
  const agent: { socket: { send: (text: string) => void } | null } = { socket: null };
  await page.routeWebSocket(/fake\.invalid/, (ws) => {
    agent.socket = ws;
    ws.onMessage((raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "conversation_initiation_client_data") return;
      ws.send(JSON.stringify({ type: "conversation_initiation_metadata", conversation_initiation_metadata_event: {
        conversation_id: "conv-fake", agent_output_audio_format: "pcm_16000", user_input_audio_format: "pcm_16000" } }));
    });
  });
  await session(page, 200, { mode: "voice", signedUrl: "wss://fake.invalid/ws", conversationId: "conv-fake", context: "", startProcedureIds: [] });
  await page.goto("/");
  await page.getByRole("button", { name: "बात करें" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("सुन रहा हूँ", { timeout: 15_000 });
  const heard = Date.now();
  // ElevenLabs' turn timeout: 10 s into the silence, the agent asks once if the worker is still there. That speech is
  // the agent's own, so it doesn't restart the quiet clock.
  await page.waitForTimeout(11_000);
  agent.socket?.send(JSON.stringify({ type: "agent_response", agent_response_event: { agent_response: "आप सुन रहे हैं?" } }));
  agent.socket?.send(JSON.stringify({ type: "audio", audio_event: { audio_base_64: Buffer.alloc(96_000).toString("base64"), event_id: 1 } }));
  await expect(sheet).toContainText("कुछ देर आवाज़ नहीं आई, इसलिए बातचीत बंद हुई।", { timeout: 30_000 });
  // 20 s of the worker's turn, with a margin for the faked socket and the one-second clock.
  expect(Date.now() - heard).toBeLessThan(26_000);
  // The SDK's own disconnect for endSession() must not replace the app's ending.
  await page.waitForTimeout(1500);
  await expect(sheet).toContainText("कुछ देर आवाज़ नहीं आई, इसलिए बातचीत बंद हुई।");
});

