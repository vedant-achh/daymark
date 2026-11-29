import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 4. A card still waiting for its answer is a change to that card, not a fix.
export const fixMistake: ProcedureDecl = {
  name: "fix_mistake",
  trigger: "The worker says an entry already saved in their record is wrong and wants it corrected or removed, such as "
    + "'kal ka paisa galat likha hai', 'woh payment do baar likh di' or 'वो एंट्री हटा दो'.",
  content: `A saved entry is never edited. A fix is a new entry that replaces the old one's details, and a removal cancels the old one with the worker's reason. The old entry stays in the record, struck through.

If the worker is correcting a card that is still waiting for their answer, it is not saved yet: report their words with \`answer_card\` as a change instead.

1. Call \`find_entries\` with what the worker said: the employer's id, the day as both from and to, or the kind of entry.
2. Make sure it is the entry they mean: say the result's \`say\`, then ask if it is that one. If several match, ask which. If none match, ask for the day or the employer.
3. Once the worker says it is the one:
   - To correct it, call \`prepare_fix\` with the entry's number as entry_seq and the whole entry as it should be. Copy every field the result gives for that entry and change only what the worker corrected. The fix replaces the whole entry, so a field you leave out is dropped, apart from the rate.
   - To remove it, ask why if they have not said, then call \`prepare_remove\` with the entry's number as entry_seq and the reason in their words.
4. The card that comes back works like any other: when the worker answers, call \`answer_card\`. On a change, call \`prepare_fix\` again for the same entry with the corrected fields.

${TOOL_FIRST}`,
};
