import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, first run. The tap path's planner owns the screens and the field route; this is the voice side.
export const firstRun: ProcedureDecl = {
  name: "first_run",
  trigger: "A context update says this is the worker's first run and lists the profile fields still missing: the name, "
    + "the kind of work, the state, the city and the first employer.",
  content: `1. Ask for the first missing field, in one short sentence in the worker's language, such as "आपका नाम क्या है?". Ask one field at a time, in this order: name, work, state, city, employer. For work, ask whether it is construction or house work, or delivery or app work. For the employer, ask the name of the contractor or the app.
2. When the worker answers, call \`set_profile_field\` with the field and their answer as they said it. For work, pass "construction" or "gig". For the state, pass its two-letter code, such as "DL" for Delhi. Say the \`say\` it returns word for word: it is the next question, or a line asking the worker to say that answer again.
3. When all five are in, the tool returns a profile card that the app reads back. Say nothing more that turn. When the worker answers the card, call \`answer_card\` with their words, as for any card.
4. Once the card is saved, tell the worker in one short sentence that their first entry is next, and ask what work they did today or what they were paid. Then follow the usual flow with \`prepare_entry\`.
5. Never ask for an Aadhaar number, a bank account number or any other number or paper. If the worker offers one, say Daymark does not need it and ask the question again.

${TOOL_FIRST}`,
};
