import type { Handler, ToolName } from "@/lib/agent/tools";
import { type MessageKey, t } from "@/lib/i18n";

type Reply = { open?: string } & Record<string, unknown>;

// A tool whose route reads the record and answers with a line, and with a screen to open when there is one. The screen
// opens through ctx.navigate, which waits while an answer card is on show.
const act = (tool: string): Handler => async (params, ctx) => {
  const res = await fetch(`/api/tools/act/${tool}`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...params, lang: ctx.lang }) }).catch(() => null);
  if (!res?.ok) return { error: "failed" };
  const { open, ...result } = (await res.json()) as Reply; // our own route's answer
  if (typeof open === "string") ctx.navigate(open);
  return result;
};

const HISAAB_REASONS: Record<string, MessageKey> = { no_days: "hisaabEmpty", too_many_documents: "docsFull", no_employer: "agentLookNoEmployer" };

// The tools that open a screen of the app for the worker to tap. None of them can send anything: a share sheet opens only
// on the worker's own tap, so each ends on the screen with that button.
export const actHandlers = {
  // The same request the hisaab button makes, so the card and its reply link are made as that button makes them. Its text is
  // shared from the document's own Send button.
  make_hisaab: async (params, ctx) => {
    const employerId = typeof params.employer_id === "string" ? params.employer_id : "";
    const res = await fetch("/api/hisaab", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ employerId }) }).catch(() => null);
    const data: { id?: string; reason?: string } = res ? await res.json().catch(() => ({})) : {};
    if (res?.status === 200 && typeof data.id === "string") {
      ctx.navigate(`/documents/${data.id}`);
      return { document_id: data.id, say: t(ctx.lang, "agentActHisaabReady") };
    }
    return { say: t(ctx.lang, (data.reason !== undefined ? HISAAB_REASONS[data.reason] : undefined) ?? "hisaabFailed") };
  },
  open_pay_stuck: act("open_pay_stuck"),
  ask_vouch: act("ask_vouch"),
  check_min_wage: act("check_min_wage"),
  verify_record: act("verify_record"),
} satisfies Partial<Record<ToolName, Handler>>;
