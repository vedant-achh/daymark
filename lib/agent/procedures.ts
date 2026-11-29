import { anythingElse } from "./procedures/anything-else.ts";
import { boardDays } from "./procedures/board-days.ts";
import { boardPack } from "./procedures/board-pack.ts";
import { catchUp } from "./procedures/catch-up.ts";
import { checkRecord } from "./procedures/check-record.ts";
import { firstConversation } from "./procedures/first-conversation.ts";
import { firstRun } from "./procedures/first-run.ts";
import { fixMistake } from "./procedures/fix-mistake.ts";
import { moneyQuestions } from "./procedures/money-questions.ts";
import { sendHisaab } from "./procedures/send-hisaab.ts";
import { settingsAndPrivacy } from "./procedures/settings-and-privacy.ts";
import { settlement } from "./procedures/settlement.ts";
import { unpaidWages } from "./procedures/unpaid-wages.ts";

export type ProcedureName = "catch_up" | "fix_mistake" | "money_questions" | "unpaid_wages" | "anything_else"
  | "first_conversation" | "settings_and_privacy" | "settlement" | "first_run" | "board_pack" | "send_hisaab" | "board_days"
  | "check_record";
export type ProcedureDecl = { name: ProcedureName; trigger: string; content: string };

// The agent's procedures, one file each. Sync writes those with content and skips the rest.
export const PROCEDURES: readonly ProcedureDecl[] = [catchUp, fixMistake, moneyQuestions, unpaidWages, anythingElse,
  firstConversation, settingsAndPrivacy, settlement, firstRun, boardPack, sendHisaab, boardDays, checkRecord];
// The procedures every session starts with: first_conversation, then the three the demo uses. Preloaded, they skip
// the model call that loads them, and sync leaves out any with no content yet. ElevenLabs' Procedures page: the agent
// keeps the five most recently started procedures, the oldest free-form ones drop out when more start, and a started
// procedure adds its content to every turn, even one the conversation never needs. Four start, so the fifth slot is
// free for one procedure a trigger loads, such as fix_mistake. first_conversation goes first on a guess that start
// order decides which counts as oldest; Step 4 checks that live.
export const START_PROCEDURES: readonly ProcedureName[] = ["first_conversation", "money_questions", "settlement",
  "board_pack"];
