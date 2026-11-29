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
export type DocModel = { asOf: string | null; note: string | null; pages: DocPage[]; footer: string; share: string };
export type DocDraft = { kind: DocKind; lang: Lang; title: string; coversFrom: string | null; coversTo: string | null;
  lastReceipt: string | null; model: DocModel };

// The newest entry's receipt code, or null for a record with no entries yet.
export function receiptOf(view: RecordView): string | null {
  const newest = view.entries.reduce<Entry | null>((last, e) => (last && last.seq > e.seq ? last : e), null);
  return newest ? receiptCode(newest.hash) : null;
}
