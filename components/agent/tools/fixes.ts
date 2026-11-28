import type { Handler, ToolName } from "@/lib/agent/tools";

const notBuilt: Handler = async () => ({ error: "not_built" });

// The tools that correct or remove a saved entry, and add an employer.
export const fixHandlers = {
  prepare_fix: notBuilt,
  prepare_remove: notBuilt,
  prepare_employer: notBuilt,
} satisfies Partial<Record<ToolName, Handler>>;
