import type { Heard } from "../engine/answer.ts";
import { normalize } from "../engine/text.ts";
import { ANSWER_TIMEOUT_MS, MAX_REOPENS, TAP_ONLY_KINDS, UNDO_OPEN_MS } from "./config.ts";
import type { CardKind, Mode } from "./config.ts";

// Which words answer which card: when a card opens to the worker's words, which words count, and the hold before a yes.
export type AgentCard = { id: string; kind: CardKind; say: string; text: string; numbers: number[]; hash: string };
export type TurnEvent =
  | { type: "card"; card: AgentCard; reread: boolean; at: number }
  | { type: "agent_text"; text: string; at: number }
  | { type: "agent_tools_only"; at: number }
  | { type: "speech_end"; at: number }
  | { type: "readback_end"; cardId: string; at: number }
  | { type: "user_words"; text: string; at: number }
  | { type: "user_activity"; at: number }
  | { type: "answer_sent" | "answer_result" | "saved" | "crossed" | "undone"; cardId: string; at: number }
  | { type: "mode"; mode: Mode; fallback: boolean; at: number }
  | { type: "ended"; at: number }
  | { type: "clock"; at: number };
// A card on screen and where it stands with the worker's words. Each state pins what its rules pin: only an open or
// saved card holds words or an openedAt, only a saved card has a savedAt, and a saved, tap-only or gone card has no
// answer due.
export type Slot = { card: AgentCard; reopens: number } & (
  // Its read-back has been handed out and words don't count yet. In voice, spokeAt is when the agent's turn ended
  // with the read-back, and the card opens at the next speech end.
  | { state: "reading"; openedAt: null; spokeAt: number | null; heard: []; answerDue: number | null; savedAt: null }
  // Open to words since openedAt. spokeAt is when the worker last spoke or typed, for the hold.
  | { state: "open"; openedAt: number; spokeAt: number | null; heard: Heard[]; answerDue: number | null; savedAt: null }
  // Closed to words. The tick still works, and its read-back handed out again opens it.
  | { state: "waiting"; openedAt: null; spokeAt: null; heard: []; answerDue: number | null; savedAt: null }
  // Saved at savedAt, and taking words until UNDO_OPEN_MS after it, unless the next card opens or an ending closes it
  // to words first. Its words count from openedAt: when it opened, or the save itself for a card that wasn't open.
  | { state: "saved"; openedAt: number; spokeAt: number | null; heard: Heard[]; answerDue: null; savedAt: number }
  // Only the tick saves it now. Words that ran out the clock stay in `heard` (the noisy-site chip reads them); a kind
  // that was tap only from the start has none.
  | { state: "tap_only"; openedAt: null; spokeAt: null; heard: Heard[]; answerDue: null; savedAt: null }
  // The record has done with it, crossed or undone.
  | { state: "gone"; openedAt: null; spokeAt: null; heard: []; answerDue: null; savedAt: null }
);
// `open` names the one card taking words: an open card, or a saved one in its Undo window.
export type Turns = { mode: Mode; fallback: boolean; slots: Slot[]; open: string | null };

// What a slot carries from one state to the next.
type Kept = Pick<Slot, "card" | "reopens" | "answerDue">;
const reading = ({ card, reopens, answerDue }: Kept, spokeAt: number | null = null): Slot =>
  ({ card, reopens, state: "reading", openedAt: null, spokeAt, heard: [], answerDue, savedAt: null });
const open = ({ card, reopens, answerDue }: Kept, at: number): Slot =>
  ({ card, reopens, state: "open", openedAt: at, spokeAt: null, heard: [], answerDue, savedAt: null });
const waiting = ({ card, reopens, answerDue }: Kept): Slot =>
  ({ card, reopens, state: "waiting", openedAt: null, spokeAt: null, heard: [], answerDue, savedAt: null });
const done = ({ card, reopens }: Kept, state: "tap_only" | "gone"): Slot =>
  ({ card, reopens, state, openedAt: null, spokeAt: null, heard: [], answerDue: null, savedAt: null });
// A card whose words ran out the 8-second clock: tap only, with the words it heard.
const lapsed = (s: Slot): Slot =>
  ({ card: s.card, reopens: s.reopens, state: "tap_only", openedAt: null, spokeAt: null, heard: s.heard, answerDue: null, savedAt: null });
// An open card keeps the words it has. Any other card's words start at the save.
const saved = (s: Slot, at: number): Slot => (s.state === "open"
  ? { ...s, state: "saved", answerDue: null, savedAt: at }
  : { card: s.card, reopens: s.reopens, state: "saved", openedAt: at, spokeAt: null, heard: [], answerDue: null, savedAt: at });

const slotOf = (t: Turns, id: string | null): Slot | undefined => t.slots.find((s) => s.card.id === id);

// Every slot through f, with `open` let go once its card no longer takes words.
function remap(t: Turns, f: (s: Slot) => Slot, open: string | null = t.open): Turns {
  const slots = t.slots.map(f);
  const held = slots.find((s) => s.card.id === open)?.state;
  return { ...t, slots, open: held === "open" || held === "saved" ? open : null };
}

// The card `id` takes the worker's words from now on, as f leaves it, and any other open card closes to them.
const taking = (t: Turns, id: string, f: (s: Slot) => Slot): Turns =>
  remap(t, (s) => (s.card.id === id ? f(s) : s.state === "open" ? waiting(s) : s), id);
// The card opens to words from `at`.
const opened = (t: Turns, id: string, at: number): Turns => taking(t, id, (s) => open(s, at));

// The clocks, run at each event's time. Words that no answer_result followed within ANSWER_TIMEOUT_MS leave their
// card to the tick, and a saved card takes words only until UNDO_OPEN_MS after its save.
function lapse(t: Turns, at: number): Turns {
  const n = remap(t, (s) => (s.answerDue !== null && at > s.answerDue ? lapsed(s) : s));
  const held = slotOf(n, n.open);
  return held?.state === "saved" && at > held.savedAt + UNDO_OPEN_MS ? { ...n, open: null } : n;
}

// Whether the text ends with the read-back word for word, once both are normalised. An empty read-back ends nothing.
function endsWithSay(text: string, say: string): boolean {
  const read = normalize(say);
  return read !== "" && ` ${normalize(text)}`.endsWith(` ${read}`);
}

export function start(mode: Mode, fallback: boolean): Turns {
  return { mode, fallback, slots: [], open: null };
}

// The turns after one event, as a new object; the input is never changed.
export function step(t: Turns, e: TurnEvent): Turns {
  // The server answers ok to a repeated save and "already" to a repeated Undo, so the window event can bring either
  // twice. The second changes nothing, and nor does a late save of a card that's gone.
  if (e.type === "saved" || e.type === "undone") {
    const was = slotOf(t, e.cardId)?.state;
    if (e.type === "saved" ? was === "saved" || was === "gone" : was !== "saved") return t;
  }
  const n = lapse(t, e.at);
  switch (e.type) {
    case "card": {
      const old = slotOf(n, e.card.id);
      // A tap-only card, a saved one and one the record has done with stay as they are.
      if (old?.state === "tap_only" || old?.state === "saved" || old?.state === "gone") return n;
      // A read-back handed out again counts as a reopen. Past MAX_REOPENS, or for a kind switched to the tap, only
      // the tick saves the card.
      const again = old !== undefined && e.reread;
      const tapOnly = TAP_ONLY_KINDS.has(e.card.kind) || (old !== undefined && e.reread && old.reopens >= MAX_REOPENS);
      const kept = { card: e.card, reopens: (old?.reopens ?? 0) + (again && !tapOnly ? 1 : 0), answerDue: old?.answerDue ?? null };
      const slot = tapOnly ? done(kept, "tap_only") : reading(kept);
      // A new card, or this one's read-back handed out again, closes the card before it to words. A saved card in its
      // Undo window keeps taking them until the new card opens.
      const closed = n.slots.map((s) => (s.state === "open" || s.state === "reading" ? waiting(s) : s));
      const slots = old ? closed.map((s) => (s.card.id === e.card.id ? slot : s)) : [...closed, slot];
      return { ...n, slots, open: slotOf(n, n.open)?.state === "saved" ? n.open : null };
    }
    case "agent_text": {
      // A later turn with words closes the open card to words. A saved card keeps them through its Undo window.
      const words = normalize(e.text) !== "";
      const shut = remap(n, (s) => (s.state === "open" && words ? waiting(s) : s));
      const read = shut.slots.find((s) => s.state === "reading");
      if (read === undefined) return shut;
      const said = endsWithSay(e.text, read.card.say);
      // With the fallback on, only the app's own read-back ending opens a card, and agent words meanwhile that don't
      // end with the say leave it waiting, as words after the say do without the fallback.
      if (n.fallback && (said || !words)) return shut;
      // The turn ended with the read-back: in chat the card opens now, in voice once the speech ends. A turn that
      // ended any other way, a cut-off one included, leaves it waiting.
      if (!said) return remap(shut, (s) => (s === read ? waiting(s) : s));
      if (n.mode === "chat") return opened(shut, read.card.id, e.at);
      return remap(shut, (s) => (s === read ? reading(s, e.at) : s));
    }
    case "speech_end": {
      // In voice, the card whose read-back the agent's turn ended with opens once the speech has ended.
      const armed = n.slots.find((s) => s.state === "reading" && s.spokeAt !== null);
      return armed && !n.fallback ? opened(n, armed.card.id, e.at) : n;
    }
    case "readback_end":
      // With the fallback on, a card opens when the app's own read-back of it ends.
      return n.fallback && slotOf(n, e.cardId)?.state === "reading" ? opened(n, e.cardId, e.at) : n;
    case "user_words":
    case "user_activity":
      // The card taking words gets the worker's, and either one marks when they last spoke or typed, for the hold.
      return remap(n, (s) => {
        if (s.card.id !== n.open || (s.state !== "open" && s.state !== "saved")) return s;
        // Words that normalise to nothing count only as a sound from the worker: no words, and no clock.
        if (e.type === "user_activity" || normalize(e.text) === "") return { ...s, spokeAt: e.at };
        const heard = [...s.heard, { text: e.text, at: e.at }];
        if (s.state === "saved") return { ...s, spokeAt: e.at, heard };
        // On an open card, the first words no answer has covered yet start the 8-second clock.
        return { ...s, spokeAt: e.at, heard, answerDue: s.answerDue ?? e.at + ANSWER_TIMEOUT_MS };
      });
    case "answer_result":
      return remap(n, (s) => (s.card.id === e.cardId ? { ...s, answerDue: null } : s));
    case "saved":
      // Every save opens its card to words until UNDO_OPEN_MS after it, open before or not, so a "nahi" or a change
      // can still undo it. A wrong undo costs only one more tick.
      return slotOf(n, e.cardId) ? taking(n, e.cardId, (s) => saved(s, e.at)) : n;
    case "crossed":
    case "undone":
      // The record has done with the card: crossed, or undone, which makes a new card for the same input.
      return remap(n, (s) => (s.card.id === e.cardId ? done(s, "gone") : s));
    case "mode":
      // A switch between Talk and Type keeps every card as it is, the open one with its words.
      return { ...n, mode: e.mode, fallback: e.fallback };
    case "ended":
      // Any ending closes every card to words and drops the answers still due, so no clock runs into a later session,
      // where a read-back handed out again opens the card afresh. The tick still works.
      return remap(n, (s) => (s.state === "open" || s.state === "reading" ? waiting({ ...s, answerDue: null })
        : { ...s, answerDue: null }), null);
    // A tools-only turn leaves the open card open, and only an answer_result stops the 8-second clock.
    case "agent_tools_only":
    case "answer_sent":
    case "clock":
      return n;
  }
}

// The worker's words since the card opened, while it takes them: open, or saved and in its Undo window. A copy, so a
// caller can't change the state through it.
export function wordsSince(t: Turns, cardId: string): Heard[] {
  return t.open === cardId ? [...(slotOf(t, cardId)?.heard ?? [])] : [];
}

// Call once HOLD_MS has passed since the worker's words ended. The yes goes only if the card is still open and the
// worker hasn't spoken, typed or crossed it since. A late call still drops on newer words, erring away from a save.
export function heldYes(t: Turns, cardId: string, wordsEndedAt: number): "go" | "dropped" {
  const s = slotOf(t, cardId);
  return s?.state === "open" && s.spokeAt !== null && s.spokeAt <= wordsEndedAt ? "go" : "dropped";
}
