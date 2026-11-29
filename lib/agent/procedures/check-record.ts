import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// "Is my record right?": the chain is worked out again by code and the short code is read aloud. It says only what
// the check returns, and nothing about what it settles for pay or a case.
export const checkRecord: ProcedureDecl = {
  name: "check_record",
  trigger: "The worker asks whether their record is right, safe or has been changed, or how someone can check it, such as "
    + "'मेरा रिकॉर्ड सही है क्या', 'kya record badla ja sakta hai' or 'मेरे रिकॉर्ड की जाँच करो'.",
  content: `The check is worked out by code from the whole record. Say what it returns and no more.

1. Call \`verify_record\` and say its \`say\` word for word, the short code included. The code is spelled out one character at a time.
2. If the worker wants to show it to someone, tell them they can read the code out. Say only that the code changes if any entry changes. Make no claim about what it settles for pay or a case.
3. If its \`say\` says the chain breaks at an entry, don't guess why. Offer the help numbers: call \`get_help\` with the topic "general".
4. If the worker means a figure, such as whether an amount owed is right, call \`get_balance\` instead and say its \`say\` word for word.

${TOOL_FIRST}`,
};
