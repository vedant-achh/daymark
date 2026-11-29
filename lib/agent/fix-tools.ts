import { problemLine } from "../i18n.ts";
import { showMade } from "./card-tools.ts";
import type { CardsApi } from "./card-tools.ts";
import { itemOf } from "./items.ts";
import type { ToolContext } from "./tools.ts";

type Result = Promise<Record<string, unknown>>;

// The conversation's part of a card's body: Task 4's route takes the card as the agent's from the conversation id.
const made = (ctx: ToolContext) => ({ conversationId: ctx.conversationId, transcript: ctx.lastUserText(), lang: ctx.lang });

// A fix replaces the saved entry's details, so the item is the whole entry as it should be.
export async function prepareFix(params: Record<string, unknown>, ctx: ToolContext, api: Pick<CardsApi, "make">): Result {
  const items = [{ kind: "fix", of: params.entry_seq, item: itemOf(params.item) }];
  return showMade(await api.make({ items, ...made(ctx) }), ctx);
}

export async function prepareRemove(params: Record<string, unknown>, ctx: ToolContext, api: Pick<CardsApi, "make">): Result {
  const items = [{ kind: "removal", of: params.entry_seq, reason: params.reason }];
  return showMade(await api.make({ items, ...made(ctx) }), ctx);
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
