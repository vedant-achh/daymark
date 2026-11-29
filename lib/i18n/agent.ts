import type { Message } from "../i18n.ts";
import * as actions from "./agent/actions.ts";
import * as board from "./agent/board.ts";
import * as cards from "./agent/cards.ts";
import * as chat from "./agent/chat.ts";
import * as firstRun from "./agent/first-run.ts";
import * as look from "./agent/look.ts";
import * as recordings from "./agent/recordings.ts";
import * as settlement from "./agent/settlement.ts";
import * as sheet from "./agent/sheet.ts";

// The agent's strings: one part file per task, so no two worktrees edit the same strings file. Every key starts with
// "agent" and then its part's name, as in agentSheet..., so two parts never share a key.
export const hi = { ...sheet.hi, ...cards.hi, ...chat.hi, ...look.hi, ...settlement.hi, ...firstRun.hi, ...board.hi,
  ...recordings.hi, ...actions.hi } satisfies Record<string, Message>;
export const en: Record<keyof typeof hi, Message> = { ...sheet.en, ...cards.en, ...chat.en, ...look.en, ...settlement.en,
  ...firstRun.en, ...board.en, ...recordings.en, ...actions.en };
export const ta: Record<keyof typeof hi, Message> = { ...sheet.ta, ...cards.ta, ...chat.ta, ...look.ta,
  ...settlement.ta, ...firstRun.ta, ...board.ta, ...recordings.ta, ...actions.ta };
