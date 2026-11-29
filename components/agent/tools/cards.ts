import { cards } from "@/components/card-flow";
import { answerCard, cardStatus, prepareEntry } from "@/lib/agent/card-tools";
import type { CardsApi } from "@/lib/agent/card-tools";
import type { Handler, ToolContext, ToolName } from "@/lib/agent/tools";
import { confirmers } from "../confirmers";
import { toastSaved } from "../saved-toast";

// The real card routes. A save by words shows the toast with Undo, as the tick's save does. A kind with no confirmer
// can't be saved by words, so its answer is null and the worker's tick saves it.
const apiFor = (ctx: ToolContext): CardsApi => ({
  make: cards.make,
  confirm: async (kind, cardId, hash, answer) => {
    const confirm = confirmers[kind];
    const reply = confirm ? await confirm(cardId, hash, answer, { mode: ctx.mode, lang: ctx.lang }) : null;
    // Only an entry has an Undo. A profile or a statement card (form, declaration, consent, delete) has nothing to bring back.
    if (reply?.status === 200 && kind === "entry") toastSaved(ctx.lang, cardId);
    return reply;
  },
  undo: cards.undo,
});

// The tools that make a card, report the worker's answer to it and say where it stands. The logic is in lib/agent/card-tools.ts.
export const cardHandlers = {
  prepare_entry: (params, ctx) => prepareEntry(params, ctx, apiFor(ctx)),
  answer_card: (params, ctx) => answerCard(params, ctx, apiFor(ctx)),
  card_status: (params, ctx) => cardStatus(params, ctx),
} satisfies Partial<Record<ToolName, Handler>>;
