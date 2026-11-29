import * as board from "@/lib/agent/board-tools";
import type { Reply } from "@/lib/agent/card-tools";
import type { Handler, ToolContext, ToolName } from "@/lib/agent/tools";

// The one place the board tools' route is called (S1: same origin, JSON). A network failure is a null reply.
const post: board.Post = async (name, body): Promise<Reply> => {
  try {
    const res = await fetch(`/api/tools/board/${name}`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(body) });
    return { status: res.status, data: (await res.json()) as Record<string, unknown> }; // our own route's answer
  } catch {
    return null;
  }
};

type Tool = (params: unknown, ctx: ToolContext, post: board.Post) => Promise<Record<string, unknown>>;
const wired = (tool: Tool): Handler => (params, ctx) => tool(params, ctx, post);

// The tools for schemes, help, forms, documents, calls, export and the settings cards. The logic is in lib/agent/board-tools.ts.
export const boardHandlers = {
  check_scheme: wired(board.checkScheme),
  get_help: wired(board.getHelp),
  fill_form: wired(board.fillForm),
  set_form_field: wired(board.setFormField),
  make_document: wired(board.makeDocument),
  share_document: wired(board.shareDocument),
  call_number: wired(board.callNumber),
  export_record: wired(board.exportRecord),
  prepare_setting: wired(board.prepareSetting),
  prepare_consent: wired(board.prepareConsent),
  prepare_delete: wired(board.prepareDelete),
} satisfies Partial<Record<ToolName, Handler>>;

// Shows the Self Declaration review's card. open_screen calls it for declaration_review.
export const openReview = (ctx: ToolContext): Promise<Record<string, unknown>> => board.reviewOpen(ctx, post);
