import test from "node:test";
import assert from "node:assert/strict";
import type { Reply } from "./card-tools.ts";
import { READBACK_FALLBACK } from "./config.ts";
import { prepareEmployer, prepareFix, prepareRemove } from "./fix-tools.ts";
import type { ToolContext } from "./tools.ts";
import type { AgentCard, TurnEvent } from "./turns.ts";

// A chat in Hindi whose last words were `words`, and what the handlers did on screen and in the turns.
function chat(words: string) {
  const did = { events: [] as TurnEvent[], shown: [] as AgentCard[], paths: [] as string[] };
  const ctx: ToolContext = { lang: "hi", mode: "chat", conversationId: "conv-1",
    turns: { get: () => ({ mode: "chat", fallback: true, slots: [], open: null }), dispatch: (e) => did.events.push(e) },
    lastUserText: () => words, now: () => 1_000, sleep: async () => {}, navigate: (path) => did.paths.push(path),
    showCard: (card) => did.shown.push(card), showAnswer: () => {}, contextUpdate: () => {} };
  return { ctx, did };
}

// A fake `cards.make` that keeps each body it is sent and answers `reply`.
function cardsAnswering(reply: Reply) {
  const bodies: object[] = [];
  return { bodies, api: { make: async (body: object) => { bodies.push(body); return reply; } } };
}

// A card as /api/cards answers it.
const CARD = { id: "card-1", status: "open", text: "कल: पूरा दिन, ₹650", say: "कल पूरा दिन, छह सौ पचास रुपये। सुधार दूँ?",
  hash: "h1", verb: "fix", numbers: [650], source: "agent", createdAt: "2026-11-29T10:00:00.000Z", decidedAt: null };

test("prepare_fix sends the corrected entry as a fix of the saved one, and shows the card it makes", async () => {
  // "kal ka 700 nahi 650 tha": yesterday's full day, entry 12, was 650 a day, not 700.
  const { ctx, did } = chat("kal ka 700 nahi 650 tha");
  const { api, bodies } = cardsAnswering({ status: 200, data: { card: CARD } });
  const result = await prepareFix({ entry_seq: 12, item: { kind: "work", employer_id: "e1", date: "2026-11-28",
    part: "full", rate: 650 } }, ctx, api);
  assert.deepEqual(bodies, [{
    items: [{ kind: "fix", of: 12, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-28", part: "full", rate: 650 } }],
    conversationId: "conv-1", transcript: "kal ka 700 nahi 650 tha", lang: "hi",
  }]);
  const card = { id: "card-1", kind: "entry", say: CARD.say, text: CARD.text, numbers: [650], hash: "h1" };
  assert.deepEqual(did.shown, [card]);
  assert.deepEqual(did.events, [{ type: "card", card, reread: false, at: 1_000 }]);
  assert.deepEqual(result, READBACK_FALLBACK.chat
    ? { card_id: "card-1", note: "The app reads this card itself. Say nothing more this turn." }
    : { card_id: "card-1", say: CARD.say });
});

test("prepare_remove sends a removal of the saved entry with the worker's reason", async () => {
  const { ctx } = chat("woh payment do baar likh di");
  const { api, bodies } = cardsAnswering({ status: 200, data: { card: CARD } });
  await prepareRemove({ entry_seq: 7, reason: "do baar likh di" }, ctx, api);
  assert.deepEqual(bodies, [{ items: [{ kind: "removal", of: 7, reason: "do baar likh di" }], conversationId: "conv-1",
    transcript: "woh payment do baar likh di", lang: "hi" }]);
});

test("a card the record refuses answers its problem's line, and shows nothing", async () => {
  const { ctx, did } = chat("woh entry hata do");
  const { api } = cardsAnswering({ status: 422, data: { problems: [{ code: "reason_required", item: 0 }] } });
  assert.deepEqual(await prepareRemove({ entry_seq: 7, reason: "" }, ctx, api), { say: "कारण लिखिए" });
  assert.deepEqual(did.shown, []);
  assert.deepEqual(did.events, []);
});

test("prepare_employer opens the employers screen with the name filled in", async () => {
  const { ctx, did } = chat("naya thekedar jodo");
  await prepareEmployer({ name: "Sharma & Sons" }, ctx);
  await prepareEmployer({ name: " शर्मा जी " }, ctx);
  assert.deepEqual(did.paths, ["/employers?add=Sharma%20%26%20Sons",
    "/employers?add=%E0%A4%B6%E0%A4%B0%E0%A5%8D%E0%A4%AE%E0%A4%BE%20%E0%A4%9C%E0%A5%80"]);
  // A blank name opens nothing and asks for the name again.
  const blank = await prepareEmployer({ name: "  " }, ctx);
  assert.equal(String(blank.say).normalize("NFC"), "यह नाम साफ़ नहीं है".normalize("NFC"));
  assert.equal(did.paths.length, 2);
});

