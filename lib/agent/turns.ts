import type { Heard } from "../engine/answer.ts";
import type { CardKind, Mode } from "./config.ts";

// Which words answer which card: when a card opens to the worker's words, which words count, and the hold before a yes.
export type AgentCard = { id: string; kind: CardKind; say: string; text: string; numbers: number[]; hash: string };
export type TurnEvent =
  | { type: "card"; card: AgentCard; reread: boolean; at: number }
  | { type: "agent_text"; text: string; at: number }
  | { type: "agent_tools_only"; at: number }
  | { type: "speech_end"; at: number }
  | { type: "readback_end"; cardId: string; at: number }
  | { type: "user_words"; text: string; at: number }
  | { type: "user_activity"; at: number }
  | { type: "answer_sent" | "answer_result" | "saved" | "crossed" | "undone"; cardId: string; at: number }
  | { type: "mode"; mode: Mode; fallback: boolean; at: number }
  | { type: "ended"; at: number }
  | { type: "clock"; at: number };
export type Slot = { card: AgentCard; state: "reading" | "open" | "waiting" | "tap_only" | "saved" | "gone";
  openedAt: number | null; spokeAt: number | null; reopens: number; heard: Heard[]; answerDue: number | null;
  savedAt: number | null };
export type Turns = { mode: Mode; fallback: boolean; slots: Slot[]; open: string | null };

const notBuilt = (): never => {
  throw new Error("not built");
};
export const start: (mode: Mode, fallback: boolean) => Turns = notBuilt;
export const step: (t: Turns, e: TurnEvent) => Turns = notBuilt;
export const wordsSince: (t: Turns, cardId: string) => Heard[] = notBuilt;
export const heldYes: (t: Turns, cardId: string, wordsEndedAt: number) => "go" | "dropped" = notBuilt;
