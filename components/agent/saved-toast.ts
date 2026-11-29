import { cards } from "@/components/card-flow";
import { toast } from "@/components/ui/toast";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// A toast with one button. The button shows it's working until its answer comes, and then the toast goes.
function withAction(title: string, type: string, timeout: number, label: string, run: () => Promise<void>): void {
  const id = toast.add({ title, type, timeout,
    actionProps: { children: label, onClick: () => {
      toast.update(id, { timeout: 0, actionProps: { children: label, "aria-disabled": true, "aria-busy": true } });
      void run().finally(() => toast.close(id));
    } } });
}

async function undo(lang: Lang, cardId: string): Promise<void> {
  const reply = await cards.undo(cardId);
  // A 409 is the server's answer, and asking again can't change it.
  if (reply?.status === 409) {
    toast.add({ title: t(lang, reply.data.reason === "day_taken" ? "undoDayTaken" : "undoClosed"), type: "error", priority: "high" });
    return;
  }
  if (reply?.status !== 200) {
    withAction(t(lang, "notUndone"), "error", 0, t(lang, "undo"), () => undo(lang, cardId));
    return;
  }
  toast.add({ title: t(lang, "undone"), type: "undone" });
  // The same input makes the card again. The conversation shows it, with its tick and cross, in the place of the old one.
  if (reply.data.card) {
    window.dispatchEvent(new CustomEvent("daymark:card-again", { detail: { was: cardId, card: reply.data.card } }));
  }
}

// Phase 1's saved toast: "सहेज लिया" with Undo for 8 seconds, for a card saved by words or by the tick in the conversation.
export function toastSaved(lang: Lang, cardId: string): void {
  withAction(t(lang, "saved"), "saved", 8000, t(lang, "undo"), () => undo(lang, cardId));
}
