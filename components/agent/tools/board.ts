import type { Handler, ToolContext, ToolName } from "@/lib/agent/tools";

const notBuilt: Handler = async () => ({ error: "not_built" });

// The tools for schemes, help, forms, documents, calls, export and the settings cards.
export const boardHandlers = {
  check_scheme: notBuilt,
  get_help: notBuilt,
  fill_form: notBuilt,
  set_form_field: notBuilt,
  make_document: notBuilt,
  share_document: notBuilt,
  call_number: notBuilt,
  export_record: notBuilt,
  prepare_setting: notBuilt,
  prepare_consent: notBuilt,
  prepare_delete: notBuilt,
} satisfies Partial<Record<ToolName, Handler>>;

// Shows the Self Declaration review's card. open_screen calls it for declaration_review.
export const openReview: (ctx: ToolContext) => Promise<Record<string, unknown>> = async () => ({ error: "not_built" });
