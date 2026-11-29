import { t } from "../i18n.ts";
import { receiptCode } from "./hash.ts";
import { carried, dayPay, filterLog } from "./projections.ts";
import type { BaseBody, Lang, RecordView } from "./types.ts";

// A cell, always quoted with inner quotes doubled. One that starts with = + - @ a tab or a carriage return would run as a
// formula in a spreadsheet, so it gets a leading ' inside the quotes (CWE-1236).
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

// A byte order mark first, so spreadsheet apps read Devanagari, then cells joined by "," and rows by CRLF.
export const toCsv = (rows: string[][]): string => `﻿${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;

// 70000 paise is "700.00": rupees, two decimals, no grouping and no symbol.
const rupeesCell = (paise: number): string => `${Math.trunc(paise / 100)}.${String(paise % 100).padStart(2, "0")}`;

// The amount a base body carries: a day's pay, a platform day's earnings or a money entry's sum. A co-worker's day is not
// the worker's pay, and a platform day may have none, so those are empty.
function amount(body: BaseBody): string {
  switch (body.kind) {
    case "work": return body.person === undefined ? rupeesCell(dayPay(body) + (body.overtimePaise ?? 0)) : "";
    case "platform_day": return body.earnedPaise === undefined ? "" : rupeesCell(body.earnedPaise);
    default: return rupeesCell(body.amountPaise);
  }
}

// The record as rows: a header in the worker's language, then one row for every entry in the order they were saved, a fix or
// a removal included. Each row says whether it is current, changed or removed.
export function recordRows(view: RecordView, lang: Lang): string[][] {
  const names = new Map(view.employers.map((e) => [e.id, e.name]));
  const bySeq = new Map(view.entries.map((e) => [e.seq, e]));
  const states = new Map(filterLog(view, {}).map((row) => [row.entry.seq, row.state]));
  // A removal is current until a later removal takes it back out.
  const undone = (seq: number): boolean => view.entries.some((o) => o.body.kind === "removal" && o.body.of === seq && !undone(o.seq));
  const stateKey = { in_effect: "csvLive", fixed: "csvFixed", removed: "csvRemoved" } as const;
  const kindOf = (body: BaseBody): string => {
    switch (body.kind) {
      case "work": {
        const part = t(lang, body.part === "full" ? "printFull" : "printHalf");
        return body.person === undefined ? part : t(lang, "printPerson", { person: body.person, part });
      }
      case "platform_day": return t(lang, "printPlatformDay");
      default: return t(lang, `kind_${body.kind}`);
    }
  };

  const header = [t(lang, "csvColSeq"), t(lang, "csvColDate"), t(lang, "csvColKind"), t(lang, "csvColEmployer"), t(lang, "csvColDetails"),
    t(lang, "csvColAmount"), t(lang, "csvColStatus"), t(lang, "csvColReceipt"), t(lang, "csvColSaved")];
  const rows = view.entries.toSorted((a, b) => a.seq - b.seq).map((entry): string[] => {
    const { body } = entry;
    const base = carried(body); // null for a removal, which carries no day or money of its own
    const target = body.kind === "removal" ? bySeq.get(body.of) : undefined;
    const about = base ?? (target ? carried(target.body) : null); // what the row is about: its own, or the removed entry's
    const state = body.kind === "removal" ? (undone(entry.seq) ? "removed" : "in_effect") : (states.get(entry.seq) ?? "in_effect");
    const details = body.kind === "removal" ? t(lang, "csvRemovalOf", { of: body.of, reason: body.reason })
      : [body.kind === "fix" ? t(lang, "csvFixOf", { of: body.of }) : "", base?.note ?? ""].filter(Boolean).join("; ");
    return [
      String(entry.seq), about?.date ?? "", base ? kindOf(base) : t(lang, "csvKindRemoval"), names.get(about?.employerId ?? "") ?? "",
      details, base ? amount(base) : "", t(lang, stateKey[state]), receiptCode(entry.hash), entry.confirmedAt,
    ];
  });
  return [header, ...rows];
}

// What the agent says when someone asks for their record as a spreadsheet, and the path that gives it.
export const csvHook = (lang: Lang): { say: string; path: string } => ({ say: t(lang, "csvSay"), path: "/api/export/csv" });
