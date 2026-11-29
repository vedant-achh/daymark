import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// Spec §7.3, procedure 9.
export const firstConversation: ProcedureDecl = {
  name: "first_conversation",
  trigger: "The worker greets Daymark or asks what it is, what it can do or what to say, such as 'namaste', "
    + "'yeh kya hai?' or 'मैं क्या बोल सकता हूँ?'.",
  content: `1. Say in two short sentences what Daymark does: it keeps a record of the worker's work and pay from what they say or type, and fills welfare forms from that record.
2. Then give three things they could say, as short examples in their language that fit their work. In Hindi, for a construction worker:
   - "आज पूरा दिन काम किया।"
   - "ठेकेदार पर कितना बाकी है?"
   - "बोर्ड का फ़ॉर्म भरना है।"
3. Stop there, so the worker can speak. If their first words already ask for something, such as logging a day, do that instead.

${TOOL_FIRST}`,
};
