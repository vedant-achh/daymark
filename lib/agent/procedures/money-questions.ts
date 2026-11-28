import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 5. One employer's screen opens with the answer, since the screen follows the conversation (§7.1).
export const moneyQuestions: ProcedureDecl = {
  name: "money_questions",
  trigger: "The worker asks how much an employer owes them, what they have been paid, their rate, about a past payment "
    + "or advance, or how many days they worked this week or this month, such as 'thekedar pe kitna baaki hai?', "
    + "'pichhli payment kab aayi?' or 'इस हफ्ते कितने दिन काम किया?'.",
  content: `Answer from the record, so every figure the worker hears is one that code worked out.

1. Call the tool that answers the question:
   - what an employer owes, has paid, their rate or the last payment: \`get_balance\`, with the employer's id from the latest context update, or with no id for all employers;
   - one day, payment, advance or deduction: \`find_entries\`;
   - days worked this week or this month: \`count_days\`.
2. When the question is about one employer, also call \`open_screen\` with that employer's screen and id, so the worker sees the breakdown while you answer.
3. Say the \`say\` of the tool that answered, word for word, and add no figure of your own.
4. If the worker wants more detail, offer to open the log with \`open_screen\`.

${TOOL_FIRST}`,
};
