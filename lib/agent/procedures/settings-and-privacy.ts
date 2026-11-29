import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 10. The delete card's own read-back asks for the worker's words, so the agent adds none.
export const settingsAndPrivacy: ProcedureDecl = {
  name: "settings_and_privacy",
  trigger: "The worker wants to change a setting such as the language, the text size, read-backs aloud, their work "
    + "type, their state or a profile detail; to turn off talking and typing to Daymark; to save or export their "
    + "record; or to delete their account, such as 'bhasha Tamil kar do', 'mera record download karna hai' or "
    + "'मेरा अकाउंट डिलीट कर दो'.",
  content: `1. For a setting, call \`prepare_setting\` with the setting and its new value. To turn off talking and typing to Daymark, call \`prepare_consent\`. When the worker answers the card, call \`answer_card\`.
2. To save or export the record, call \`export_record\`, as print for the full record or csv for a spreadsheet file. It opens the save step on screen.
3. To delete the account:
   - First say what goes: their account and everything in their record, after a 7-day wait. Then offer to save a copy of the record with \`export_record\` first, and wait for the answer.
   - Then call \`prepare_delete\`. Its read-back asks the worker to say in their own words that they want this, so stop once it has been read: add no question of your own, and never suggest what they should say. When they answer, call \`answer_card\` with their words.

${TOOL_FIRST}`,
};
