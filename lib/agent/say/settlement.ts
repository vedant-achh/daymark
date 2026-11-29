import type { Lang, RecordView } from "../../engine/types.ts";

// What the worker is owed when they say the account is settled: the amount, the unpaid days, the question about a
// missed payment and the gap, in the worker's words.
export type Settlement = { owedPaise: number; days: string[]; askMissed: string; gap: string };

// Null until the settlement check is written.
export const settlementOf: (view: RecordView, employerId: string, now: Date, lang: Lang) => Settlement | null = () => null;
