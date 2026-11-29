import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// The days the construction board counts, and a co-worker's word for days the record is thin on. The agent says nothing
// about whether the worker will get anything from the board.
export const boardDays: ProcedureDecl = {
  name: "board_days",
  trigger: "The worker says they need to finish or add their days for the construction board, or asks how many more days "
    + "they need, such as 'बोर्ड के लिए दिन पूरे करने हैं', 'board ke liye din kam pad rahe hain' or 'कितने दिन और चाहिए?'. "
    + "Only when the board is meant; days worked this week or this month are a money question.",
  content: `Count the days from the record, then offer a co-worker's word for the days the record is thin on. Say nothing about whether the worker will get anything from the board.

1. Call \`count_days\` with scope "board" and say its \`say\` word for word. Its card shows the days counted and the days still needed.
2. If days are still needed, say in one or two short sentences that the record holds only the days the worker has entered, and that a co-worker who worked beside them can say yes to those days. Ask if they want to ask one.
3. If they do, ask which employer the days were at, and the co-worker's name if they have one in mind. Call \`ask_vouch\` with the employer's id from the latest context update, and the name only if they said it. Say its \`say\` word for word. The worker checks the dates on the form and taps share. You send nothing.
4. If days are missing from the record itself, offer to add them: the worker says the days and you make a card with \`prepare_entry\`.
5. For the board's form or papers, call \`open_screen\` with screen "board_pack".

${TOOL_FIRST}`,
};
