import type { Handler, ToolName } from "@/lib/agent/tools";

const notBuilt: Handler = async () => ({ error: "not_built" });

// The tools that open a screen and read the record.
export const lookHandlers = {
  open_screen: notBuilt,
  get_balance: notBuilt,
  find_entries: notBuilt,
  count_days: notBuilt,
} satisfies Partial<Record<ToolName, Handler>>;
