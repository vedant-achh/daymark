import { VERDICTS } from "../engine/answer.ts";
import type { Answer, AnswerCall } from "../engine/answer.ts";
import { isPlainObject } from "../engine/validate.ts";
import type { Problem } from "../engine/validate.ts";
import { problemLine, t } from "../i18n.ts";
import type { Card } from "../record/record.ts";
import { HOLD_MS, MAX_REOPENS, READBACK_FALLBACK, TAP_ONLY_KINDS, UNDO_OPEN_MS } from "./config.ts";
import type { CardKind } from "./config.ts";
import { itemsFrom } from "./items.ts";
import { TOOLS } from "./tools.ts";
import type { ToolContext } from "./tools.ts";
import { heldYes, wordsSince } from "./turns.ts";
import type { AgentCard, Slot } from "./turns.ts";

// What a card route answers, as Phase 1's `cards` functions give it: null when the network failed.
export type Reply = { status: number; data: Record<string, unknown> } | null;
// The card routes a tool handler calls. Tests pass a fake one.
export type CardsApi = { make(body: object): Promise<Reply>; confirm(kind: CardKind, cardId: string, hash: string, answer?: Answer): Promise<Reply>; undo(cardId: string): Promise<Reply> };

type Result = Promise<Record<string, unknown>>;
type Line = "agentCardsSaved" | "agentCardsWhatWrong" | "agentCardsTick" | "agentCardsChanged";

// Notes go to the agent and are never spoken, so they stay in English. Lines the worker hears come from the strings part.
export const FALLBACK_NOTE = "The app reads this card itself. Say nothing more this turn.";
const DROPPED_NOTE = "The worker said more. Call answer_card again with all their words since the card opened.";
const CHANGE_NOTE = "The worker wants a change. Call prepare_entry again with the corrected fields.";
const TOO_LATE_NOTE = "That card is saved and can't be undone any more. Use prepare_fix to correct it.";
const TOOL_TIMEOUT_MS = (TOOLS.find((tool) => tool.name === "prepare_entry")?.timeoutS ?? 20) * 1000;

const line = (ctx: ToolContext, key: Line): string => t(ctx.lang, key);
const slotOf = (ctx: ToolContext, id: string): Slot | undefined =>
  ctx.turns.get().slots.find((s) => s.card.id.toLowerCase() === id.toLowerCase());

// A card from /api/cards, shown and in the turns, or the one line to say when the record refused it. Every kind of card
// the tools make comes through here, so each one is read back by the app while the fallback is on. A late card (made
// after the tool's time limit, whose result the agent no longer gets) is shown and left waiting.
export function showMade(reply: Reply, ctx: ToolContext, late = false): Record<string, unknown> {
  if (reply?.status === 200 && isPlainObject(reply.data.card)) {
    const { id, say, text, numbers, hash } = reply.data.card as Card;
    const card: AgentCard = { id, kind: "entry", say, text, numbers, hash };
    ctx.turns.dispatch({ type: "card", card, reread: false, at: ctx.now() });
    ctx.showCard(card);
    if (late) {
      ctx.contextUpdate(`Context update: card ${id} is on screen now, waiting for the worker. Don't tell them it failed.`);
      return { card_id: id };
    }
    if (!READBACK_FALLBACK[ctx.mode]) return { card_id: id, say };
    ctx.readBack?.(card);
    return { card_id: id, note: FALLBACK_NOTE };
  }
  const [problem] = reply?.status === 422 && Array.isArray(reply.data.problems) ? reply.data.problems as Problem[] : [];
  return problem ? { say: problemLine(ctx.lang, problem.code) } : { error: "not_made" };
}

export async function prepareEntry(params: unknown, ctx: ToolContext, api: CardsApi): Result {
  const items = itemsFrom(params);
  if (items === null) {
    const count = isPlainObject(params) && Array.isArray(params.items) ? params.items.length : 0;
    return { say: problemLine(ctx.lang, count === 0 ? "bad_input" : "too_many_items") };
  }
  const started = ctx.now();
  const reply = await api.make({ items, conversationId: ctx.conversationId, transcript: ctx.lastUserText(), lang: ctx.lang });
  return showMade(reply, ctx, ctx.now() - started > TOOL_TIMEOUT_MS);
}

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

// The agent's answer as a call, or null when a field is missing or the wrong type.
function callOf(params: unknown): AnswerCall | null {
  if (!isPlainObject(params)) return null;
  const { card_id, verdict, quote, numbers } = params;
  const known = VERDICTS.find((v) => v === verdict);
  if (typeof card_id !== "string" || known === undefined || typeof quote !== "string" || !Array.isArray(numbers)
    || !numbers.every(isNumber)) return null;
  return { cardId: card_id, verdict: known, quote, numbers };
}

// Where a card stands, with the line to say. A waiting card's read-back comes back until it has reopened twice, and the
// tick line after that. This never opens a card.
function statusOf(slot: Slot, ctx: ToolContext): Record<string, unknown> {
  if (slot.state === "saved") return { status: "saved", say: line(ctx, "agentCardsSaved") };
  if (slot.state === "gone") return { status: "changed", say: line(ctx, "agentCardsChanged") };
  const tick = slot.state === "tap_only" || slot.reopens >= MAX_REOPENS;
  return { status: "waiting", say: tick ? line(ctx, "agentCardsTick") : slot.card.say };
}

export async function cardStatus(params: unknown, ctx: ToolContext): Result {
  const slot = isPlainObject(params) && typeof params.card_id === "string" ? slotOf(ctx, params.card_id) : undefined;
  return slot ? statusOf(slot, ctx) : { error: "no_such_card" };
}

// The card's read-back handed out again, which opens it once it has been said, or the tick line once it has been
// reopened as often as it may be.
function readAgain(slot: Slot, ctx: ToolContext): Record<string, unknown> {
  if (slot.state === "tap_only" || slot.reopens >= MAX_REOPENS) return { say: line(ctx, "agentCardsTick") };
  ctx.turns.dispatch({ type: "card", card: slot.card, reread: true, at: ctx.now() });
  if (!READBACK_FALLBACK[ctx.mode]) return { say: slot.card.say };
  ctx.readBack?.(slot.card);
  return { card_id: slot.card.id, note: FALLBACK_NOTE };
}

// A yes: held for HOLD_MS after the worker's last words, then confirmed with every word since the card opened.
async function yes(call: AnswerCall, slot: Slot, ctx: ToolContext, api: CardsApi): Result {
  const { card } = slot;
  if (slot.state === "tap_only" || TAP_ONLY_KINDS.has(card.kind)) return { say: line(ctx, "agentCardsTick") };
  // A card that isn't open to words, or has heard none, is read again first.
  if (slot.state !== "open" || slot.spokeAt === null) return readAgain(slot, ctx);
  const wordsEndedAt = slot.spokeAt;
  const wait = wordsEndedAt + HOLD_MS - ctx.now();
  if (wait > 0) await ctx.sleep(wait);
  // The tick may have won while the yes was held.
  const now = slotOf(ctx, card.id);
  if (now?.state === "saved") return statusOf(now, ctx);
  if (now?.state === "gone") return statusOf(now, ctx);
  if (heldYes(ctx.turns.get(), card.id, wordsEndedAt) === "dropped") return { note: DROPPED_NOTE };
  const heard = wordsSince(ctx.turns.get(), card.id);
  const reply = await api.confirm(card.kind, card.id, card.hash, { call: { ...call, cardId: card.id }, heard });
  if (reply?.status === 200) {
    ctx.turns.dispatch({ type: "saved", cardId: card.id, at: ctx.now() });
    return { say: line(ctx, "agentCardsSaved") };
  }
  if (reply?.status === 409) {
    const reason = reply.data.reason;
    if (reason === "unclear") return readAgain(slotOf(ctx, card.id) ?? slot, ctx);
    return { say: line(ctx, reason === "crossed" || reason === "undone" ? "agentCardsChanged" : "agentCardsTick") };
  }
  return { error: "not_saved" };
}

export async function answerCard(params: unknown, ctx: ToolContext, api: CardsApi): Result {
  const call = callOf(params);
  if (call === null) return { error: "bad_answer" };
  const slot = slotOf(ctx, call.cardId);
  if (slot === undefined) return { error: "no_such_card" };
  const id = slot.card.id;
  ctx.turns.dispatch({ type: "answer_sent", cardId: id, at: ctx.now() });
  try {
    if (slot.state === "gone") return statusOf(slot, ctx);
    if (slot.state === "saved") {
      // The tick won the race, so nothing is confirmed. A no or a change inside the Undo window undoes the save first.
      const undoable = (call.verdict === "no" || call.verdict === "change") && ctx.now() <= slot.savedAt + UNDO_OPEN_MS;
      if (!undoable) return statusOf(slot, ctx);
      if ((await api.undo(id))?.status !== 200) return { note: TOO_LATE_NOTE };
    }
    switch (call.verdict) {
      case "yes": return await yes(call, slot, ctx, api);
      case "no": return { say: line(ctx, "agentCardsWhatWrong") };
      case "unclear": return readAgain(slot, ctx);
      case "change": return { note: CHANGE_NOTE };
      case "other": return {};
    }
  } finally {
    ctx.turns.dispatch({ type: "answer_result", cardId: id, at: ctx.now() });
  }
}
