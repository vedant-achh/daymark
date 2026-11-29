import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_TIMEOUT_MS, HOLD_MS, MAX_REOPENS, TAP_ONLY_KINDS, UNDO_OPEN_MS } from "./config.ts";
import type { CardKind } from "./config.ts";
import { heldYes, start, step, wordsSince } from "./turns.ts";
import type { AgentCard, TurnEvent, Turns } from "./turns.ts";

// Catch-up's two ranges, each read back with the code-written question every read-back ends in.
const a: AgentCard = { id: "a", kind: "entry", say: "23 से 28 नवंबर, शर्मा जी के यहाँ छह दिन, सात सौ रुपये रोज़। लिख दूँ?",
  text: "23 से 28 नवंबर, शर्मा जी, 6 दिन, ₹700 रोज़", numbers: [23, 28, 6, 700], hash: "hash-a" };
const b: AgentCard = { id: "b", kind: "entry", say: "1 से 5 दिसंबर, शर्मा जी के यहाँ पाँच दिन, सात सौ रुपये रोज़। लिख दूँ?",
  text: "1 से 5 दिसंबर, शर्मा जी, 5 दिन, ₹700 रोज़", numbers: [1, 5, 700], hash: "hash-b" };

const card = (c: AgentCard, at: number, reread = false): TurnEvent => ({ type: "card", card: c, reread, at });
const agent = (text: string, at: number): TurnEvent => ({ type: "agent_text", text, at });
const worker = (text: string, at: number): TurnEvent => ({ type: "user_words", text, at });
const speechEnd = (at: number): TurnEvent => ({ type: "speech_end", at });

// Every state is deep-frozen before it's stepped, so a step that changed its input would throw.
function frozen<T>(value: T): T {
  if (typeof value === "object" && value !== null) Object.values(Object.freeze(value)).forEach(frozen);
  return value;
}
const play = (t: Turns, ...events: TurnEvent[]): Turns => events.reduce((s, e) => step(frozen(s), e), t);
const stateOf = (t: Turns, id: string) => t.slots.find((s) => s.card.id === id)?.state;
// Card a, read back in chat at 100 and open to words from then.
const openInChat = (): Turns => play(start("chat", false), card(a, 0), agent(`ठीक है। ${a.say}`, 100));

test("in chat a card opens when the agent's text ends with its say", () => {
  const shown = play(start("chat", false), card(a, 0));
  assert.equal(stateOf(shown, "a"), "reading");
  // Devanagari digits and no closing marks: the same words as the say once both are normalised.
  const t = play(shown, agent("ठीक है। २३ से २८ नवंबर, शर्मा जी के यहाँ छह दिन, सात सौ रुपये रोज़ लिख दूँ", 100));
  assert.equal(stateOf(t, "a"), "open");
  assert.equal(t.open, "a");
});

test("a card stays waiting when the agent adds words after the say", () => {
  const t = play(start("chat", false), card(a, 0), agent(`${a.say} और कुछ?`, 100));
  assert.equal(stateOf(t, "a"), "waiting");
  assert.equal(t.open, null);
});

test("in voice a card opens only at speech end after the matching text", () => {
  // A speech that ends before the read-back's text has come opens nothing.
  const read = play(start("voice", false), card(a, 0), speechEnd(50), agent(a.say, 100));
  assert.equal(stateOf(read, "a"), "reading");
  const t = play(read, speechEnd(4000));
  assert.equal(stateOf(t, "a"), "open");
  assert.equal(t.open, "a");
});

test("with the fallback on, a card opens at its readback end", () => {
  // The agent's text and speech open nothing, and neither does another card's read-back ending.
  const t = play(start("voice", true), card(a, 0), agent(a.say, 100), speechEnd(200), { type: "readback_end", cardId: "b", at: 300 });
  assert.equal(stateOf(t, "a"), "reading");
  const opened = play(t, { type: "readback_end", cardId: "a", at: 3000 });
  assert.equal(stateOf(opened, "a"), "open");
  assert.equal(opened.open, "a");
});

test("with the fallback on, agent words during the read-back keep the card waiting", () => {
  // The app is still reading card a back when the agent asks something else, so the worker's haan answers that.
  const t = play(start("voice", true), card(a, 0), agent("कल का भी लिखूँ?", 1000), { type: "readback_end", cardId: "a", at: 3000 },
    worker("haan", 3500));
  assert.equal(stateOf(t, "a"), "waiting");
  assert.equal(t.open, null);
  assert.deepEqual(wordsSince(t, "a"), []);
  // The tick still saves it, and a re-read the agent doesn't talk over opens it.
  assert.equal(stateOf(play(t, { type: "saved", cardId: "a", at: 4000 }), "a"), "saved");
  const again = play(t, card(a, 10_000, true), { type: "readback_end", cardId: "a", at: 13_000 }, worker("haan", 13_500));
  assert.equal(stateOf(again, "a"), "open");
  assert.deepEqual(wordsSince(again, "a"), [{ text: "haan", at: 13_500 }]);
});

test("words said before the card opened don't count", () => {
  // The worker says हाँ over the read-back while it's still playing.
  const t = play(start("voice", false), card(a, 0), agent(a.say, 100), worker("हाँ", 1500), speechEnd(4000), worker("हाँ जी", 4800));
  assert.deepEqual(wordsSince(t, "a"), [{ text: "हाँ जी", at: 4800 }]);
});

test("a later agent turn with words closes the card; a tools-only turn doesn't", () => {
  const tools = play(openInChat(), { type: "agent_tools_only", at: 200 });
  assert.equal(stateOf(tools, "a"), "open");
  // The agent asks something else, so the worker's हाँ answers that and not the card.
  const t = play(tools, agent("कल का भी लिखूँ?", 300), worker("हाँ", 900));
  assert.equal(stateOf(t, "a"), "waiting");
  assert.equal(t.open, null);
  assert.deepEqual(wordsSince(t, "a"), []);
});

test("a new card closes the previous one to words", () => {
  // Catch-up's second range arrives. A हाँ during its read-back counts for neither card.
  const t = play(openInChat(), card(b, 200), worker("हाँ", 250), agent(b.say, 300), worker("हाँ", 900));
  assert.equal(stateOf(t, "a"), "waiting");
  assert.equal(t.open, "b");
  assert.deepEqual(wordsSince(t, "a"), []);
  assert.deepEqual(wordsSince(t, "b"), [{ text: "हाँ", at: 900 }]);
});

test("the third reread makes the card tap only", () => {
  // The worker talks over every read-back, so the turn the SDK reports is cut off before the say ends.
  const talkedOver = (at: number): TurnEvent[] => [agent(a.say, at), agent("23 से 28 नवंबर, शर्मा जी के", at + 400), speechEnd(at + 500)];
  let t = play(start("voice", false), card(a, 0), ...talkedOver(100));
  // A card reopens at most MAX_REOPENS times.
  for (let n = 1; n <= MAX_REOPENS; n++) {
    t = play(t, card(a, n * 1000, true), ...talkedOver(n * 1000 + 100));
    assert.equal(stateOf(t, "a"), "waiting");
  }
  t = play(t, card(a, 9000, true), agent(a.say, 9100), speechEnd(9600));
  assert.equal(stateOf(t, "a"), "tap_only");
  assert.equal(t.open, null);
});

test("no answer within 8 s of the worker's words makes the card tap only", () => {
  // answer_card was called, but its result never came.
  const heard = play(openInChat(), worker("हाँ", 1000), { type: "answer_sent", cardId: "a", at: 2000 });
  const due = 1000 + ANSWER_TIMEOUT_MS;
  assert.equal(stateOf(play(heard, { type: "clock", at: due }), "a"), "open");
  const t = play(heard, { type: "clock", at: due + 1 });
  assert.equal(stateOf(t, "a"), "tap_only");
  assert.equal(t.open, null);
  // A result in time stops the clock.
  assert.equal(stateOf(play(heard, { type: "answer_result", cardId: "a", at: 3000 }, { type: "clock", at: due + 1 }), "a"), "open");
});

test("a tap-only kind never opens", (ctx) => {
  // TAP_ONLY_KINDS stays empty until the golden set sends a kind back to the tap, so this test switches delete.
  ctx.mock.method(TAP_ONLY_KINDS, "has", (kind: CardKind) => kind === "delete");
  const remove: AgentCard = { ...a, id: "d", kind: "delete" };
  const t = play(start("chat", false), card(remove, 0), agent(remove.say, 100));
  assert.equal(stateOf(t, "d"), "tap_only");
  assert.equal(t.open, null);
});

test("words or activity within 1.5 s of the yes drop it", () => {
  // "haan", a second's pause, then the change.
  const yes = play(openInChat(), worker("haan", 1000));
  assert.equal(heldYes(play(yes, worker("par advance 400 tha", 2000)), "a", 1000), "dropped");
  assert.equal(heldYes(play(yes, { type: "user_activity", at: 2000 }), "a", 1000), "dropped");
});

test("a cross within 1.5 s of the yes drops it", () => {
  const t = play(openInChat(), worker("haan", 1000), { type: "crossed", cardId: "a", at: 2000 });
  assert.equal(heldYes(t, "a", 1000), "dropped");
});

test("a quiet 1.5 s lets the yes go", () => {
  // The agent's answer_card call is a tools-only turn, so the card stays open through the hold.
  const t = play(openInChat(), worker("haan", 1000), { type: "agent_tools_only", at: 1800 },
    { type: "answer_sent", cardId: "a", at: 1900 }, { type: "clock", at: 1000 + HOLD_MS });
  assert.equal(heldYes(t, "a", 1000), "go");
});

test("words within 8 s of a save still count; after that they don't", () => {
  // "haan", the save, the agent's saved line, then "nahi, ruko" while Undo shows.
  const saved = play(openInChat(), worker("haan", 1000), { type: "saved", cardId: "a", at: 2500 }, agent("सहेज लिया।", 2600));
  const end = 2500 + UNDO_OPEN_MS;
  const within = play(saved, worker("nahi, ruko", end));
  assert.deepEqual(wordsSince(within, "a"), [{ text: "haan", at: 1000 }, { text: "nahi, ruko", at: end }]);
  const after = play(saved, worker("nahi, ruko", end + 1));
  assert.deepEqual(wordsSince(after, "a"), []);
  assert.equal(stateOf(after, "a"), "saved");
});

test("a tick save of a card that wasn't open still takes words for 8 s", (ctx) => {
  // The agent added a question after the read-back, so card a waits and the worker's हाँ goes to no card. Then the tick.
  const waited = play(start("chat", false), card(a, 0), agent(`${a.say} और कुछ?`, 100), worker("हाँ", 200));
  const saved = play(waited, { type: "saved", cardId: "a", at: 500 });
  assert.equal(stateOf(saved, "a"), "saved");
  assert.equal(saved.open, "a");
  // Its words start at the save, and they keep counting whatever the agent says, until the Undo window ends.
  const end = 500 + UNDO_OPEN_MS;
  const within = play(saved, agent("सहेज लिया।", 600), worker("nahi, ruko", end));
  assert.deepEqual(wordsSince(within, "a"), [{ text: "nahi, ruko", at: end }]);
  const after = play(saved, worker("nahi, ruko", end + 1));
  assert.equal(stateOf(after, "a"), "saved");
  assert.equal(after.open, null);
  assert.deepEqual(wordsSince(after, "a"), []);
  // A tap-only kind is no different, since an undo is the safe direction.
  ctx.mock.method(TAP_ONLY_KINDS, "has", (kind: CardKind) => kind === "delete");
  const remove: AgentCard = { ...a, id: "d", kind: "delete" };
  const tapped = play(start("chat", false), card(remove, 0), { type: "saved", cardId: "d", at: 500 }, worker("nahi", 1000));
  assert.equal(stateOf(tapped, "d"), "saved");
  assert.deepEqual(wordsSince(tapped, "d"), [{ text: "nahi", at: 1000 }]);
});

test("a saved card keeps its Undo words while the next card is being read", () => {
  // Catch-up: "haan", the save and the agent's saved line, then the next range's card while "nahi, ruko" comes in.
  const t = play(openInChat(), worker("haan", 1000), { type: "saved", cardId: "a", at: 2500 }, agent("सहेज लिया।", 2600),
    card(b, 3000), worker("nahi, ruko", 5000));
  assert.equal(stateOf(t, "b"), "reading");
  assert.equal(t.open, "a");
  assert.deepEqual(wordsSince(t, "a"), [{ text: "haan", at: 1000 }, { text: "nahi, ruko", at: 5000 }]);
  assert.deepEqual(wordsSince(t, "b"), []);
  // Its own window still ends UNDO_OPEN_MS after the save if the next card hasn't opened by then.
  const late = play(t, worker("ruko", 2501 + UNDO_OPEN_MS));
  assert.equal(late.open, null);
  assert.deepEqual(wordsSince(late, "a"), []);
});

test("the next card opening ends the saved card's words", () => {
  const before = play(openInChat(), worker("haan", 1000), { type: "saved", cardId: "a", at: 2500 }, card(b, 3000));
  assert.equal(before.open, "a");
  const t = play(before, agent(b.say, 3100), worker("haan", 4000));
  assert.equal(stateOf(t, "a"), "saved");
  assert.equal(t.open, "b");
  assert.deepEqual(wordsSince(t, "a"), []);
  assert.deepEqual(wordsSince(t, "b"), [{ text: "haan", at: 4000 }]);
});

test("words that normalise to nothing start no clock", () => {
  // A blank transcript gives the agent nothing to answer, so it counts only as the worker making a sound.
  const t = play(openInChat(), worker(" ... ", 1000), { type: "clock", at: 1001 + ANSWER_TIMEOUT_MS });
  assert.equal(stateOf(t, "a"), "open");
  assert.deepEqual(wordsSince(t, "a"), []);
});

test("an ending closes the open card to words, and after a re-read the words from before the ending don't count", () => {
  const ended = play(openInChat(), worker("ruko", 1000), { type: "ended", at: 2000 }, worker("haan", 2500));
  assert.equal(stateOf(ended, "a"), "waiting");
  assert.equal(ended.open, null);
  assert.deepEqual(wordsSince(ended, "a"), []);
  // A later session: card_status hands back the read-back, the agent says it, and the worker answers.
  const t = play(ended, card(a, 60_000, true), agent(a.say, 60_100), worker("haan", 61_000));
  assert.equal(stateOf(t, "a"), "open");
  assert.deepEqual(wordsSince(t, "a"), [{ text: "haan", at: 61_000 }]);
});

test("a switch between voice and chat keeps the open card open, with its words", () => {
  const voice = play(start("voice", false), card(a, 0), agent(a.say, 100), speechEnd(4000), worker("haan", 4500));
  const t = play(voice, { type: "mode", mode: "chat", fallback: true, at: 5000 });
  assert.deepEqual([t.mode, t.fallback, t.open], ["chat", true, "a"]);
  assert.deepEqual(t.slots, voice.slots);
  assert.deepEqual(wordsSince(play(t, worker("ji", 5500)), "a"), [{ text: "haan", at: 4500 }, { text: "ji", at: 5500 }]);
});

test("a repeated saved or undone changes nothing", () => {
  // The server answers ok to a second save and "already" to a second Undo, so the window event can come twice.
  const saved = play(openInChat(), worker("haan", 1000), { type: "saved", cardId: "a", at: 2500 });
  assert.equal(stateOf(saved, "a"), "saved");
  assert.deepEqual(play(saved, { type: "saved", cardId: "a", at: 4000 }), saved);
  // Undo makes a new card for the same input, so the undone card is gone for good.
  const undone = play(saved, { type: "undone", cardId: "a", at: 5000 });
  assert.equal(stateOf(undone, "a"), "gone");
  assert.deepEqual(play(undone, { type: "undone", cardId: "a", at: 6000 }), undone);
  // A late copy of the first save doesn't bring it back either.
  assert.deepEqual(play(undone, { type: "saved", cardId: "a", at: 6500 }), undone);
});
