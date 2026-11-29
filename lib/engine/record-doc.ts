import { printText } from "../i18n/print.ts";
import { todayIST } from "./dates.ts";
import { type DocBlock, type DocDraft, integrityOf, receiptOf } from "./document.ts";
import { receiptCode } from "./hash.ts";
import { LOCALE } from "./languages.ts";
import { rupees } from "./money.ts";
import { balances, dayPay, type InEffect, inEffect } from "./projections.ts";
import type { BaseBody, Lang, RecordView } from "./types.ts";

// "28 नवंबर 2026": the year stays, since a record can run past one.
function dayLabel(date: string, lang: Lang, month: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month, year: "numeric", timeZone: "UTC" })
    .format(Date.parse(`${date}T00:00:00Z`)).replaceAll("\u0970", ""); // the abbreviation sign is missing from the Anek subset
}

const dateOf = (x: InEffect): string => x.body.date;

// The full record (§6.5): the worker, every entry in effect from the oldest day on, and what each employer owes. One
// page in the worker's language. A record with no entries still makes a page, with no dates to cover.
export function recordDocument(view: RecordView, now: Date, lang: Lang): DocDraft {
  const p = (key: Parameters<typeof printText>[1], vars?: Record<string, string>) => printText(lang, key, vars);
  const employerName = new Map(view.employers.map((e) => [e.id, e.name]));
  const nameOf = (id: string): string => {
    const name = employerName.get(id);
    if (name === undefined) throw new Error(`recordDocument: the record names employer ${id}, which the worker doesn't have`);
    return name;
  };
  const what = (body: BaseBody): string => {
    switch (body.kind) {
      case "work": {
        const part = p(body.part === "full" ? "printFull" : "printHalf");
        return body.person === undefined ? part : p("printPerson", { person: body.person, part });
      }
      case "platform_day": return p("printPlatformDay");
      case "payment": return p("printPayment");
      case "advance": return p("printAdvance");
      case "deduction": return p("printDeduction");
    }
  };
  // A co-worker's day isn't the worker's pay, and a platform day may have no amount.
  const amount = (body: BaseBody): string => {
    switch (body.kind) {
      case "work": return body.person === undefined ? rupees(dayPay(body) + (body.overtimePaise ?? 0)) : "-";
      case "platform_day": return body.earnedPaise === undefined ? "-" : rupees(body.earnedPaise);
      default: return rupees(body.amountPaise);
    }
  };

  // By the day the work was on, then the order it was saved, so a day saved late sits where it belongs.
  const live = inEffect(view.entries).toSorted((a, b) => dateOf(a).localeCompare(dateOf(b)) || a.seq - b.seq);
  const first = view.entries.reduce<RecordView["entries"][number] | null>((low, e) => (low && low.seq < e.seq ? low : e), null);
  const began = first ? todayIST(new Date(first.receivedAt)) : null;
  const today = todayIST(now);

  const owing = balances(view).byEmployer.filter((b) => b.owedPaise > 0);
  const blocks: DocBlock[] = [
    { kind: "fields", rows: [
      { label: p("printName"), value: view.worker.name, tag: "record" },
      ...(began === null ? [] : [{ label: p("printBegan"), value: dayLabel(began, lang), tag: "record" as const }]),
    ] },
  ];
  if (live.length === 0) {
    blocks.push({ kind: "text", text: p("printNoEntries") });
  } else {
    blocks.push({
      kind: "table",
      columns: [p("printColDate"), p("printColWhat"), p("printColEmployer"), p("printColAmount"), p("printColReceipt")],
      rows: live.map((x) => [dayLabel(dateOf(x), lang, "short"), what(x.body), nameOf(x.body.employerId), amount(x.body), receiptCode(x.entry.hash)]),
    });
    blocks.push({ kind: "text", text: p("printBalances") });
    blocks.push({
      kind: "table",
      columns: [p("printColEmployer"), p("printColEarned"), p("printColSettled"), p("printColOwed")],
      rows: balances(view).byEmployer
        .filter((b) => live.some((x) => x.body.employerId === b.employerId))
        .map((b) => [
          nameOf(b.employerId),
          rupees(b.workedPaise + b.overtimePaise + b.earnedPaise),
          rupees(b.paidPaise + b.advancePaise + b.deductionPaise),
          b.owedPaise >= 0 ? rupees(b.owedPaise) : `${rupees(-b.owedPaise)} ${p("printOverpaid")}`,
        ]),
    });
  }

  const share = began === null ? p("printShareNone")
    : [p("printShare", { from: dayLabel(began, lang), to: dayLabel(today, lang) }),
      ...owing.map((b) => p("printShareOwes", { employer: nameOf(b.employerId), amount: rupees(b.owedPaise) }))].join("\n");

  return {
    kind: "record", lang, title: p("printTitle"),
    coversFrom: began, coversTo: began === null ? null : today,
    lastReceipt: receiptOf(view),
    model: { asOf: null, note: null, pages: [{ lang, heading: p("printTitle"), blocks }], footer: p("printFooter"), share, integrity: integrityOf(view) },
  };
}
