import type { Entry, Lang, RecordView } from "./types.ts";

// Every document, whatever made it. Its strings are written out in the page's language when it's made, so a saved
// document never changes (§9). `kind` is a plain string, so each plan adds its own kinds without a shared list.
export type SourceTag = "record" | "said" | "portal";
export type DocBlock =
  | { kind: "fields"; rows: { label: string; value: string; tag?: SourceTag }[] }
  | { kind: "table"; columns: string[]; rows: string[][] }
  | { kind: "text"; text: string }
  | { kind: "sign"; lines: string[] }; // labelled blanks someone fills by hand
export type DocPage = { lang: Lang; heading: string; blocks: DocBlock[] };
export type DocModel = { asOf: string | null; note: string | null; pages: DocPage[]; footer: string; share: string };
export type DocDraft = { kind: string; lang: Lang; title: string; coversFrom: string | null; coversTo: string | null;
  lastReceipt: string | null; model: DocModel };

// The newest entry's receipt code, the first 8 hex characters of its hash, or null for a record with no entries yet.
export function receiptOf(view: RecordView): string | null {
  const newest = view.entries.reduce<Entry | null>((last, e) => (last && last.seq > e.seq ? last : e), null);
  return newest ? newest.hash.slice(0, 8) : null;
}
