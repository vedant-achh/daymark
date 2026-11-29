import type { Handler, ToolName } from "@/lib/agent/tools";

const notBuilt: Handler = async () => ({ error: "not_built" });

// The tools that make a card, report the worker's answer to it and say where it stands.
export const cardHandlers = {
  prepare_entry: notBuilt,
  answer_card: notBuilt,
  card_status: notBuilt,
} satisfies Partial<Record<ToolName, Handler>>;
