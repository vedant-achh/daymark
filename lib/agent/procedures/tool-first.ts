// The first-call rule, which ends every record procedure. In text trials the model wrote its plan in English before
// the tool call, and in voice that plan is spoken.
export const TOOL_FIRST = "Every word you write reaches the worker. In a turn that calls a tool, call it before you "
  + "write anything, in any language, not even a plan. Then answer from its result: say its `say` word for word, or do "
  + "what its note asks.";
