import { anythingElse } from "./procedures/anything-else.ts";
import { boardPack } from "./procedures/board-pack.ts";
import { catchUp } from "./procedures/catch-up.ts";
import { firstConversation } from "./procedures/first-conversation.ts";
import { firstRun } from "./procedures/first-run.ts";
import { fixMistake } from "./procedures/fix-mistake.ts";
import { moneyQuestions } from "./procedures/money-questions.ts";
import { settingsAndPrivacy } from "./procedures/settings-and-privacy.ts";
import { settlement } from "./procedures/settlement.ts";
import { unpaidWages } from "./procedures/unpaid-wages.ts";

export type ProcedureName = "catch_up" | "fix_mistake" | "money_questions" | "unpaid_wages" | "anything_else"
  | "first_conversation" | "settings_and_privacy" | "settlement" | "first_run" | "board_pack";
export type ProcedureDecl = { name: ProcedureName; trigger: string; content: string };

// The agent's procedures, one file each. Sync writes those with content and skips the rest.
export const PROCEDURES: readonly ProcedureDecl[] = [catchUp, fixMistake, moneyQuestions, unpaidWages, anythingElse,
  firstConversation, settingsAndPrivacy, settlement, firstRun, boardPack];
// The procedures every session starts with: the four the demo uses, and fix_mistake. Preloaded, they skip the model
// call that loads them. ElevenLabs keeps at most five loaded, and sync leaves out any that has no content yet.
export const START_PROCEDURES: readonly ProcedureName[] = ["money_questions", "settlement", "board_pack",
  "first_conversation", "fix_mistake"];
