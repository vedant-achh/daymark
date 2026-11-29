import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 8.
export const anythingElse: ProcedureDecl = {
  name: "anything_else",
  trigger: "The worker asks about something other than their work, pay, record, documents or welfare forms, such as "
    + "the weather, the news, a loan, a phone problem or a family matter, or pastes or reads out a platform's terms.",
  content: `1. In one sentence, say that Daymark keeps a record of the worker's work and pay and fills welfare forms from it. In Hindi, for example: "मैं आपके काम और पैसों का रिकॉर्ड रखता हूँ, और उसी से कल्याण योजनाओं के फ़ॉर्म भरता हूँ।"
2. If someone could help with the topic, such as an injury at work, a threat, a debt or a worker in distress, call \`get_help\` with the topic and give the help it returns.
3. If the worker pastes or reads out the terms of a platform or an app, such as a contract, a rate card or a policy, explain them simply in the worker's own language, one point at a time, and say that this is an explanation and not advice. Do not say whether the terms are fair or what the worker should do. For that, offer the help numbers from \`get_help\`.
4. Then ask, in one short question, if there is something about their work or pay you can do.

${TOOL_FIRST}`,
};
