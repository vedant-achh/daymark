import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 7. No advice on the law and no promises: the help numbers come from get_help. The balance comes
// first, then the pay-is-stuck sheet, then the weekly hisaab link, which the worker sends with their own tap.
export const unpaidWages: ProcedureDecl = {
  name: "unpaid_wages",
  trigger: "The worker says an employer has not paid them, is refusing to pay or is holding back their wages, and wants "
    + "help, such as 'मालिक पैसे नहीं दे रहा', 'thekedar paise nahi de raha', 'teen hafte se payment nahi aayi' or "
    + "'मेरा पैसा रोक लिया है'.",
  content: `Stay with what the record shows and who can help. Questions about the law are for the people at the help numbers.

1. Call \`get_balance\` for that employer and say its \`say\` word for word, so the worker hears what the record shows as owed.
2. If something is owed, call \`open_pay_stuck\` with that employer's id and say its \`say\` word for word. The sheet it opens has a reminder message, a one-page summary to print for a helpline or labour office, and the help numbers. The worker sends or prints from it. You send nothing.
3. Before any number, ask one question: was the work for a central body, such as railways, mines, ports, a central company or their contractor, or for a state body or none of these? Wait for the answer.
4. Call \`get_help\` with the topic "unpaid wages". If the work was for a central body, give SAMADHAN first. If it was for a state body, give the worker's own state labour helpline first, which comes first in what \`get_help\` returns. Then give the other options in one or two short sentences: who each one is and how to reach them. When the worker picks one, show its call card with \`call_number\`.
5. Offer the weekly hisaab: the week's days and what is owed, with a link the employer opens to say ok or wrong. If the worker says yes, call \`make_hisaab\` once with the employer's id and say its \`say\` word for word. Never say it was sent: the worker taps send.
6. If the worker asks what the law says, what the employer has to do or whether the money will come, say that the people at the help numbers can answer that, and offer the numbers again.

${TOOL_FIRST}`,
};
