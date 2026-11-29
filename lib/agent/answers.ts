import type { Lang } from "../engine/types.ts";

// The answer cards' shape (B23). Code writes every string in the card's language, and the component only lays them out.
export type Receipt = { code: string; seq: number }; // the entry hash's first 8 hex; a tap opens /log?entry=<seq>
export type AnswerChip = { label: string; path: string }; // a plain tap that opens a screen, never a message to the agent
// `more` is where the receipt row's "+N" goes: the log, narrowed to what the card is about.
type Base = { id: string; lang: Lang; title: string; tag: "record" | "help"; say: string; chips: AnswerChip[]; more: string };
export type AnswerCard = Base & (
  | { kind: "balance"; owed: string; lines: string[]; paid: string | null; last: string | null;
      receipts: Receipt[]; how: { text: string; receipt: Receipt }[] }
  // `platforms` is one row per app for the gig pack, each against its own threshold; it is empty otherwise.
  | { kind: "count"; count: number; need: number; left: string | null; renews: string | null;
      platforms: { name: string; days: number; need: number }[]; receipts: Receipt[] }
  | { kind: "entries"; rows: { text: string; receipt: Receipt }[] }
  | { kind: "scheme"; conditions: { text: string; value: string | null; mark: "met" | "not_met" | "unknown" }[]; end: string }
  | { kind: "help"; numbers: { label: string; does: string; tel: string }[] }
);
