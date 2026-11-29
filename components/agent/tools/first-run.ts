import type { Handler, ToolName } from "@/lib/agent/tools";

const notBuilt: Handler = async () => ({ error: "not_built" });

// The tool that takes first run's answers by voice.
export const firstRunHandlers = {
  set_profile_field: notBuilt,
} satisfies Partial<Record<ToolName, Handler>>;
