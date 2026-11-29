import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 8. The check only reads the record: it never says an account is or isn't settled beyond what
// the record shows, and it gives no advice.
export const settlement: ProcedureDecl = {
  name: "settlement",
  trigger: "The worker says an employer's account is settled or that they have been paid everything, such as 'Sharma ji "
    + "ka hisaab poora ho gaya', 'सारे पैसे मिल गए' or 'hisaab clear hai'.",
  content: `Check the worker's word against the record, once, without arguing.

1. Call \`get_balance\` with that employer's id from the latest context update and settled_claim set to true.
2. If its settlement field is null, nothing is owed in the record. Say its \`say\` word for word and stop.
3. Otherwise say the settlement.askMissed line word for word, once, and wait. Say no amount before the worker answers.
4. If the worker names a payment they received, call \`prepare_entry\` with it as a payment: the amount, the day and the employer's id. Don't ask the question again, and don't open the screen.
5. If the worker says nothing is missing, call \`open_screen\` with screen "employer", the employer's id and filter "settlement". After its result, say the settlement.gap line word for word. Then offer the weekly hisaab to send that employer. If the worker says yes, call \`make_hisaab\` once with the employer's id and say its \`say\` word for word. Never say it was sent: the worker taps send.

The record decides, so never call the account settled or unsettled in your own words.

${TOOL_FIRST}`,
};
