import type { Handler, ToolName } from "@/lib/agent/tools";
import { actHandlers } from "./tools/act";
import { boardHandlers } from "./tools/board";
import { cardHandlers } from "./tools/cards";
import { firstRunHandlers } from "./tools/first-run";
import { fixHandlers } from "./tools/fixes";
import { lookHandlers } from "./tools/look";

// One handler for each declared tool. A tool with no handler fails the typecheck here, and a handler named for no
// declared tool fails it in its group's file, since a spread isn't checked for extra names.
export const toolHandlers: { [K in ToolName]: Handler } = {
  ...cardHandlers,
  ...fixHandlers,
  ...lookHandlers,
  ...firstRunHandlers,
  ...boardHandlers,
  ...actHandlers,
};
