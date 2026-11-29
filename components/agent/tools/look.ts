import type { AnswerCard } from "@/lib/agent/answers";
import { screenPath } from "@/lib/agent/say/balance";
import type { Handler, ToolName } from "@/lib/agent/tools";
import { t } from "@/lib/i18n";
import { openReview } from "./board";

type Reply = { card?: AnswerCard | null } & Record<string, unknown>;

// A look tool: the route reads the record and answers with a line, figures and a card. The card goes to the phone, so
// receipts and rows stay there, and the agent gets the rest.
const look = (tool: "get_balance" | "find_entries" | "count_days"): Handler => async (params, ctx) => {
  const res = await fetch(`/api/tools/${tool}`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...params, lang: ctx.lang }) });
  if (!res.ok) return { error: "failed" };
  const { card, ...result } = (await res.json()) as Reply; // our own route's answer
  if (card) ctx.showAnswer(card);
  return result;
};

const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

// The tools that open a screen and read the record.
export const lookHandlers = {
  // Answers at once. The screen opens through ctx.navigate, which waits while an answer card is on show.
  open_screen: async (params, ctx) => {
    const screen = text(params.screen) ?? "";
    if (screen === "declaration_review") return openReview(ctx);
    const path = screenPath(screen, text(params.id), text(params.filter));
    if (path === null) return { error: "unknown_screen" };
    ctx.navigate(path);
    return { opened: screen, say: t(ctx.lang, "agentLookOpened") };
  },
  get_balance: look("get_balance"),
  find_entries: look("find_entries"),
  count_days: look("count_days"),
} satisfies Partial<Record<ToolName, Handler>>;
