import { FALLBACK_NOTE } from "@/lib/agent/card-tools";
import { READBACK_FALLBACK } from "@/lib/agent/config";
import type { Handler, ToolName } from "@/lib/agent/tools";
import type { AgentCard } from "@/lib/agent/turns";
import { isPlainObject } from "@/lib/engine/validate";
import { isFirstRunField } from "@/lib/first-run";
import type { FirstRunField } from "@/lib/first-run";

// The answers this conversation has had so far, as the worker said them, by conversation. Nothing is saved before the
// profile card's yes; the route checks every one of these again on each call and builds the card from them.
const heard = new Map<string, Partial<Record<FirstRunField, string>>>();

// The profile card out of the route's reply, or null when the reply holds none.
function cardOf(data: Record<string, unknown>): AgentCard | null {
  const { card } = data;
  if (!isPlainObject(card)) return null;
  const { id, say, text, hash, numbers } = card;
  if (typeof id !== "string" || typeof say !== "string" || typeof text !== "string" || typeof hash !== "string"
    || !Array.isArray(numbers) || !numbers.every((n) => typeof n === "number")) return null;
  return { id, kind: "profile", say, text, numbers, hash };
}

// Takes one of first run's answers by voice. The route's `say` is the next question or the line asking again, and the last
// answer brings the signed profile card, which is read back and answered like any card.
const setProfileField: Handler = async (params, ctx) => {
  const { field, value } = params;
  if (!isFirstRunField(field) || typeof value !== "string") return { error: "bad_answer" };
  const so_far = heard.get(ctx.conversationId) ?? {};
  const response = await fetch("/api/start/field", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ field, value, via: "voice", heard: so_far }) }).catch(() => null);
  const data: unknown = await response?.json().catch(() => ({}));
  const reply = isPlainObject(data) ? data : {};
  if (response?.status === 422 && typeof reply.say === "string") return { say: reply.say };
  if (response?.status !== 200) return { error: "not_saved" };
  const card = cardOf(reply);
  if (card) {
    heard.delete(ctx.conversationId);
    ctx.turns.dispatch({ type: "card", card, reread: false, at: ctx.now() });
    ctx.showCard(card);
    if (!READBACK_FALLBACK[ctx.mode]) return { card_id: card.id, say: card.say };
    ctx.readBack?.(card);
    return { card_id: card.id, note: FALLBACK_NOTE };
  }
  heard.set(ctx.conversationId, { ...so_far, [field]: value });
  return { say: reply.say, next: reply.next };
};

// The tool that takes first run's answers by voice.
export const firstRunHandlers = {
  set_profile_field: setProfileField,
} satisfies Partial<Record<ToolName, Handler>>;
