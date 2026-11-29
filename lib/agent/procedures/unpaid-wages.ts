import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 7. No advice on the law and no promises: the help numbers come from get_help.
export const unpaidWages: ProcedureDecl = {
  name: "unpaid_wages",
  trigger: "The worker says an employer has not paid them, is refusing to pay or is holding back their wages, and wants "
    + "help, such as 'thekedar paise nahi de raha', 'teen hafte se payment nahi aayi' or 'मेरा पैसा रोक लिया है'.",
  content: `Stay with what the record shows and who can help. Questions about the law are for the people at the help numbers.

1. Call \`get_balance\` for that employer and say its \`say\` word for word, so the worker hears what the record shows as owed.
2. Before any number, ask one question: was the work for a central body, such as railways, mines, ports, a central company or their contractor, or for a state body or none of these? Wait for the answer.
3. Call \`get_help\` with the topic "unpaid wages". If the work was for a central body, give SAMADHAN first. If it was for a state body, give the worker's own state labour helpline first, which comes first in what \`get_help\` returns. Then give the other options in one or two short sentences: who each one is and how to reach them. When the worker picks one, show its call card with \`call_number\`.
4. Offer a helpline case summary: a document made from the record that the worker can show a helpline or a labour office. Make it with \`make_document\` once they say yes, and share it with \`share_document\` only when they ask.
5. If the worker asks what the law says, what the employer has to do or whether the money will come, say that the people at the help numbers can answer that, and offer the numbers again.

${TOOL_FIRST}`,
};
