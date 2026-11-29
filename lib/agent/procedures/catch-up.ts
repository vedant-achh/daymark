import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 2.
export const catchUp: ProcedureDecl = {
  name: "catch_up",
  trigger: "The worker says they forgot to log some work, or that days are missing from their record, and wants to "
    + "fill in past days, such as 'pichhle hafte ka likhna bhool gaya', 'kuch din chhoot gaye' or 'पिछले महीने के दिन रह गए'.",
  content: `Catch up one employer and one run of days at a time. Only one card at a time can take the worker's answer in words, and a short card is easier for them to check.

1. Ask which employer the missing days were with, then ask for the first and the last day they worked there. Ask one question a turn.
2. Call \`prepare_entry\` for that one run of days, with the first day as date and the last day as to.
3. Wait until \`answer_card\` or \`card_status\` says the card is saved, or the worker has turned it down. Then ask about the next run of days or the next employer.
4. Log only the days the worker names. If they are unsure about a day, leave it out and tell them they can add it when they remember.

${TOOL_FIRST}`,
};
