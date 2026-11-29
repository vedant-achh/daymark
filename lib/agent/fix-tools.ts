import { isPlainObject } from "../engine/validate.ts";
import type { Problem } from "../engine/validate.ts";
import { problemLine } from "../i18n.ts";
import type { Card } from "../record/record.ts";
import type { CardsApi, Reply } from "./card-tools.ts";
import { READBACK_FALLBACK } from "./config.ts";
import type { ToolContext } from "./tools.ts";
import type { AgentCard } from "./turns.ts";

type Result = Promise<Record<string, unknown>>;

// The tool's item in Phase 1's shape: employer_id becomes { id } and new_employer { newName }, and every other field
// goes through as it is, for validate to check or refuse.
// ponytail: the same mapping as Task 7's itemsFrom; once that is in, call it here instead.
function baseItem(item: unknown): unknown {
  if (!isPlainObject(item)) return item;
  const { employer_id, new_employer, ...rest } = item;
  return { ...rest, employer: { ...(employer_id === undefined ? {} : { id: employer_id }),
    ...(new_employer === undefined ? {} : { newName: new_employer }) } };
}

// A card from /api/cards, shown and in the turns, or the one line to say when the record refused it.
// ponytail: prepare_entry's path in Task 7 adds the read-back player and the late-card line; route this through it.
function shown(reply: Reply, ctx: ToolContext): Record<string, unknown> {
  if (reply?.status === 200 && isPlainObject(reply.data.card)) {
    const { id, say, text, numbers, hash } = reply.data.card as Card;
    const card: AgentCard = { id, kind: "entry", say, text, numbers, hash };
    ctx.turns.dispatch({ type: "card", card, reread: false, at: ctx.now() });
    ctx.showCard(card);
    return READBACK_FALLBACK[ctx.mode]
      ? { card_id: id, note: "The app reads this card itself. Say nothing more this turn." }
      : { card_id: id, say };
  }
  const [problem] = reply?.status === 422 && Array.isArray(reply.data.problems) ? reply.data.problems as Problem[] : [];
  return problem ? { say: problemLine(ctx.lang, problem.code) } : { error: "not_made" };
}

// The conversation's part of a card's body: Task 4's route takes the card as the agent's from the conversation id.
const made = (ctx: ToolContext) => ({ conversationId: ctx.conversationId, transcript: ctx.lastUserText(), lang: ctx.lang });

// A fix replaces the saved entry's details, so the item is the whole entry as it should be.
export async function prepareFix(params: Record<string, unknown>, ctx: ToolContext, api: Pick<CardsApi, "make">): Result {
  const items = [{ kind: "fix", of: params.entry_seq, item: baseItem(params.item) }];
  return shown(await api.make({ items, ...made(ctx) }), ctx);
}

export async function prepareRemove(params: Record<string, unknown>, ctx: ToolContext, api: Pick<CardsApi, "make">): Result {
  const items = [{ kind: "removal", of: params.entry_seq, reason: params.reason }];
  return shown(await api.make({ items, ...made(ctx) }), ctx);
}

// Phase 1's employer form saves without a card, so this opens it with the name filled in and the worker saves it.
// ponytail: phone and site aren't passed on; the form asks for them.
export async function prepareEmployer(params: Record<string, unknown>, ctx: ToolContext): Result {
  const name = typeof params.name === "string" ? params.name.trim() : "";
  if (name === "") return { say: problemLine(ctx.lang, "name_invalid") };
  ctx.navigate(`/employers?add=${encodeURIComponent(name)}`);
  return { opened: "employers", note: "The form to add this employer is open with the name filled in. Ask the worker "
    + "to check it and save it. Nothing is saved until they do." };
}
