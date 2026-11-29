import type { ProcedureDecl } from "../procedures.ts";
import { TOOL_FIRST } from "./tool-first.ts";

// The weekly hisaab the worker sends an employer. Code makes it from the record and the worker's tap sends it.
export const sendHisaab: ProcedureDecl = {
  name: "send_hisaab",
  trigger: "The worker wants to send an employer their weekly hisaab, or to make the week's account to show an employer, "
    + "such as 'हिसाब भेजना है', 'Sharma ji ko hisaab bhejna hai' or 'इस हफ्ते का हिसाब बनाओ'. Not for a worker who says an "
    + "account is settled or that the employer is not paying.",
  content: `The hisaab is made from the record by code, and the worker sends it. You never send it.

1. Find the employer: the one the worker named, matched to the latest context update. If they named none and have more than one, ask which, in one short question.
2. Call \`make_hisaab\` with that employer's id, once, and say its \`say\` word for word. It opens the hisaab on screen with a send button. Speak no figure from it.
3. The worker taps send. You can't, and you never say it was sent. The employer opens a link and answers ok or wrong.
4. If its \`say\` says nothing was written this week, offer to add the week's days: the worker says them and you make a card with \`prepare_entry\`.
5. If the worker asks whether an employer has answered, call \`open_screen\` with screen "employer" and the id. That screen shows the reply.

${TOOL_FIRST}`,
};
