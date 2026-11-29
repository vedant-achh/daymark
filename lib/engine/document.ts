import { receiptCode } from "./hash.ts";
import type { Entry, Lang, RecordView } from "./types.ts";

// Every document, whatever made it. Its strings are written out in the page's language when it's made, so a saved
// document never changes (§9).
// The kinds plan 03's tasks make: the full record (Task 1), the board pack's copy sheet (Task 2), its sign page and
// age affidavit (Task 3) and the Self Declaration (Task 4). A task that makes a new kind adds it here.
export type DocKind = "record" | "board_sheet" | "board_sign" | "board_affidavit" | "board_declaration"
  | "hisaab" | "case";
export type SourceTag = "record" | "said" | "portal";
export type DocBlock =
  | { kind: "fields"; rows: { label: string; value: string; tag?: SourceTag }[] }
  | { kind: "table"; columns: string[]; rows: string[][] }
  | { kind: "text"; text: string }
  | { kind: "sign"; lines: string[] }; // labelled blanks someone fills by hand
export type DocPage = { lang: Lang; heading: string; blocks: DocBlock[] };
// The chain as it stood when the document was made: the newest entry's hash, how many entries, and when the first and
// the newest were received (ISO times). Only the full record and the case summary carry it.
export type Integrity = { head: string; count: number; first: string; last: string };
export type DocModel = { asOf: string | null; note: string | null; pages: DocPage[]; footer: string; share: string; integrity?: Integrity };
export type DocDraft = { kind: DocKind; lang: Lang; title: string; coversFrom: string | null; coversTo: string | null;
  lastReceipt: string | null; model: DocModel };

// The chain's head hash, entry count and first and last times, or undefined for a record with no entries yet.
export function integrityOf(view: RecordView): Integrity | undefined {
  const [low, high] = view.entries.reduce<[Entry, Entry] | null>((r, e) => (r ? [e.seq < r[0].seq ? e : r[0], e.seq > r[1].seq ? e : r[1]] : [e, e]), null) ?? [];
  return low && high ? { head: high.hash, count: view.entries.length, first: low.receivedAt, last: high.receivedAt } : undefined;
}

// The newest entry's receipt code, or null for a record with no entries yet.
export function receiptOf(view: RecordView): string | null {
  const newest = view.entries.reduce<Entry | null>((last, e) => (last && last.seq > e.seq ? last : e), null);
  return newest ? receiptCode(newest.hash) : null;
}
