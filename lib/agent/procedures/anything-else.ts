import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 8.
export const anythingElse: ProcedureDecl = {
  name: "anything_else",
  trigger: "The worker asks about something other than their work, pay, record, documents or welfare forms, such as "
    + "the weather, the news, a loan, a phone problem or a family matter.",
  content: `1. In one sentence, say that Daymark keeps a record of the worker's work and pay and fills welfare forms from it. In Hindi, for example: "मैं आपके काम और पैसों का रिकॉर्ड रखता हूँ, और उसी से कल्याण योजनाओं के फ़ॉर्म भरता हूँ।"
2. If someone could help with the topic, such as an injury at work, a threat, a debt or a worker in distress, call \`get_help\` with the topic and give the help it returns.
3. Then ask, in one short question, if there is something about their work or pay you can do.

${TOOL_FIRST}`,
};
