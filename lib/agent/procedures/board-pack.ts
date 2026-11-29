import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// The 1:25 beat: the board form, the Self Declaration and the pack's documents, and what a scheme asks. The agent never
// says a statement for the worker, and never says whether the worker meets a scheme.
export const boardPack: ProcedureDecl = {
  name: "board_pack",
  trigger: "The worker wants to fill in the construction board's form or make its papers, or asks what a scheme needs, "
    + "such as 'Board ka form bhar do', 'board ke liye kya chahiye', 'e-Shram ke liye kya chahiye?' or 'बोर्ड का पैक बनाओ'.",
  content: `Fill the board form from the record and the worker's answers, one question at a time.

1. Call \`fill_form\` with the form "board_pack" and say its \`say\` word for word. It asks for the first missing field and returns that field's id as \`next\`.
2. When the worker answers, call \`set_form_field\` with the form, the field id from \`next\` and the answer. Send a date as YYYY-MM-DD and a yes or no as "yes" or "no". For who signs, send "none", "union", "officer", "local_body" or "employer:" and the employer ids from the context update, joined by commas. Send what they said and nothing you worked out. Say its \`say\` word for word, and when it has a \`next\`, that \`say\` asks the next question.
3. If the worker says no one will sign, such as 'Sharma ji sign nahi karenge', send the signer as "none". The next question asks why.
4. When \`set_form_field\` returns a \`card_id\`, the form's answers are on screen to check. Wait for the worker. When they answer, call \`answer_card\` with their words. If they want to change an answer, call \`set_form_field\` again with the new one.
5. When the form is saved, call \`open_screen\` with screen "declaration_review". It shows the days the Self Declaration will cover. Say its \`say\` word for word and wait. Read out no numbers yourself.
6. The Self Declaration is the worker's own statement. Only they say that they checked the days. When they do, call \`answer_card\` with their exact words. Never say 'मैंने जाँच लिया' for them, never answer for them, and never call \`make_document\` with kind "declaration".
7. Make a page of the pack with \`make_document\` and kind "sheet", "sign" or "affidavit", only when the worker asks for it. Share it with \`share_document\` only when they ask.
8. For 'what does e-Shram need' or a question about another scheme, call \`check_scheme\` with "board", "eshram" or "pmsym" and say its \`say\` word for word. Say nothing about whether the worker gets or qualifies for the scheme. Each condition is met, not met or not known, and the worker confirms at a CSC, with the board or on 14434.
9. If the worker asks for a number to call, call \`get_help\` and then \`call_number\` with the id they pick.

Never ask for an Aadhaar or a bank number.

${TOOL_FIRST}`,
};
