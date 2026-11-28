import { cards } from "@/components/card-flow";
import { prepareEmployer, prepareFix, prepareRemove } from "@/lib/agent/fix-tools";
import type { Handler, ToolName } from "@/lib/agent/tools";

// The tools that correct or remove a saved entry, and add an employer. The logic is in lib/agent/fix-tools.ts.
export const fixHandlers = {
  prepare_fix: (params, ctx) => prepareFix(params, ctx, cards),
  prepare_remove: (params, ctx) => prepareRemove(params, ctx, cards),
  prepare_employer: prepareEmployer,
} satisfies Partial<Record<ToolName, Handler>>;
