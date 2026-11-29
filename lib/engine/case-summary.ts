import { helpFor } from "../help.ts";
import { t } from "../i18n.ts";
import { todayIST } from "./dates.ts";
import { type DocBlock, type DocDraft, integrityOf, receiptOf } from "./document.ts";
import { receiptCode } from "./hash.ts";
import { LOCALE } from "./languages.ts";
import { isSkill, minWageCheck, minWageLines } from "./min-wage.ts";
import { rupees } from "./money.ts";
import { balances, dayPay, daysOf, filterLog } from "./projections.ts";
import type { BaseBody, Lang, RecordView, Worker } from "./types.ts";

const SHARE_LIMIT = 1000;

// "28 नवंबर 2026": the year stays, since a case can run past one.
const dayLabel = (date: string, lang: Lang): string =>
  new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(Date.parse(`${date}T00:00:00Z`)).replaceAll("॰", ""); // the abbreviation sign is missing from the Anek subset

// One employer's case as a document the worker can print or send (§6.5): who, the days and rates, the money, every entry
// for that employer in date order with its receipt (a changed or removed one stays, and says so), and the state's numbers.
// Null for an employer with no entries.
// With the worker's level of work, a Delhi construction case also carries the notified minimum wage next to the rate.
export function caseSummary(view: RecordView, employerId: string, worker: Pick<Worker, "name" | "state" | "phone">, now: Date, lang: Lang,
  skill: string | null = null): DocDraft | null {
  const employer = view.employers.find((e) => e.id === employerId);
  const balance = balances(view).byEmployer.find((b) => b.employerId === employerId);
  const receipt = receiptOf(view);
  const rows = filterLog(view, { employerId })
    .toSorted((a, b) => a.body.date.localeCompare(b.body.date) || a.entry.seq - b.entry.seq);
  // The span runs over the worker's own days; an employer with only money entries is covered by those dates instead.
  const days = rows.filter((r) => r.state === "in_effect" && (r.body.kind === "platform_day" || (r.body.kind === "work" && r.body.person === undefined)));
  const span = (days.length > 0 ? days : rows).map((r) => r.body.date);
  const [from, to] = [span[0], span.at(-1)];
  if (!employer || !balance || receipt === null || from === undefined || to === undefined) return null;

  const what = (body: BaseBody): string => {
    switch (body.kind) {
      case "work": {
        const part = t(lang, body.part === "full" ? "printFull" : "printHalf");
        return body.person === undefined ? part : t(lang, "printPerson", { person: body.person, part });
      }
      case "platform_day": return t(lang, "printPlatformDay");
      case "payment": return t(lang, "printPayment");
      case "advance": return t(lang, "printAdvance");
      case "deduction": return t(lang, "printDeduction");
    }
  };
  // A co-worker's day isn't the worker's pay, and a platform day may have no amount: those cells stay empty.
  const amount = (body: BaseBody): string => {
    switch (body.kind) {
      case "work": return body.person === undefined ? rupees(dayPay(body) + (body.overtimePaise ?? 0)) : "";
      case "platform_day": return body.earnedPaise === undefined ? "" : rupees(body.earnedPaise);
      default: return rupees(body.amountPaise);
    }
  };
  const status = { in_effect: "caseLive", fixed: "caseFixed", removed: "caseRemoved" } as const;
  const range = (a: string, b: string): string =>
    a === b ? dayLabel(a, lang) : t(lang, "caseRange", { from: dayLabel(a, lang), to: dayLabel(b, lang) });

  const earned = balance.workedPaise + balance.overtimePaise;
  const owed = balance.owedPaise;
  // A half day counts as half, as the document's own line says "4 full, 1 half".
  const dayCount = balance.fullDays + balance.halfDays / 2 + balance.platformDays;
  // The head is the whole record's newest hash, which is the receipt code; the count and times are this employer's rows,
  // the ones the table lists.
  const whole = integrityOf(view);
  const times = rows.map((r) => r.entry.receivedAt).toSorted();
  const integrity = whole && times.length > 0 ? { ...whole, count: rows.length, first: times[0] ?? whole.first, last: times.at(-1) ?? whole.last } : whole;
  const record = (label: string, value: string) => ({ label, value, tag: "record" as const });

  const dayRows = [
    ...(balance.fullDays + balance.halfDays > 0 ? [record(t(lang, "caseDays"), daysOf(lang, balance))] : []),
    ...(balance.platformDays > 0 ? [record(t(lang, "casePlatformDays"), String(balance.platformDays))] : []),
    ...balance.periods.map((p) => record(t(lang, "caseRate"), t(lang, "caseRatePeriod", { rate: rupees(p.ratePaise), range: range(p.from, p.to) }))),
  ];
  const wage = skill !== null && isSkill(skill) && employer.kind !== "platform" && view.worker.pack === "construction"
    ? minWageCheck(view, employerId, skill, worker.state, now) : null;
  const wageText = wage && minWageLines(lang, wage, employer.name);
  const wageBlocks: DocBlock[] = !wage || !wageText || wage.ratePaise === null ? [] : [
    { kind: "text", text: t(lang, "mwTitle") },
    { kind: "text", text: [wageText.head, wageText.rate, wageText.total, wageText.stale].filter((line) => line !== null).join(" ") },
    { kind: "fields", rows: [{ label: t(lang, "mwSource"), value: wage.order.orderUrl }] },
  ];
  const blocks: DocBlock[] = [
    { kind: "fields", rows: [
      record(t(lang, "printName"), worker.name),
      ...(worker.phone ? [record(t(lang, "perCasePhone"), worker.phone)] : []),
      record(t(lang, "caseEmployer"), employer.name),
      ...(employer.phone ? [record(t(lang, "casePhone"), employer.phone)] : []),
      ...(employer.site ? [record(t(lang, "caseSite"), employer.site)] : []),
    ] },
    ...(dayRows.length > 0 ? [{ kind: "text", text: t(lang, "caseHeadDays") } as const, { kind: "fields", rows: dayRows } as const] : []),
    { kind: "text", text: t(lang, "caseHeadMoney") },
    { kind: "fields", rows: [
      record(t(lang, "caseEarned"), rupees(earned)),
      record(t(lang, "casePaid"), rupees(balance.paidPaise)),
      record(t(lang, "caseAdvance"), rupees(balance.advancePaise)),
      ...(balance.deductionPaise > 0 ? [record(t(lang, "caseDeduction"), rupees(balance.deductionPaise))] : []),
      owed >= 0 ? record(t(lang, "caseOwed"), rupees(owed)) : record(t(lang, "caseOverpaid"), rupees(-owed)),
    ] },
    ...wageBlocks,
    { kind: "text", text: t(lang, "caseHeadTimeline") },
    { kind: "table",
      columns: [t(lang, "printColDate"), t(lang, "printColWhat"), t(lang, "printColAmount"), t(lang, "caseColStatus"), t(lang, "printColReceipt")],
      rows: rows.map((r) => [dayLabel(r.body.date, lang), what(r.body), amount(r.body), t(lang, status[r.state]), receiptCode(r.entry.hash)]) },
    { kind: "text", text: t(lang, "caseHeadHelp") },
    { kind: "fields", rows: helpFor(worker.state, "wages").filter((row) => row.topics.includes("wages")).map((row) => ({ label: row.name, value: row.shown })) },
  ];

  const title = t(lang, "caseDocTitle", { employer: employer.name });
  const share = t(lang, owed >= 0 ? "caseShare" : "caseShareOver", {
    employer: employer.name, count: dayCount, owed: rupees(Math.abs(owed)), from: dayLabel(from, lang), to: dayLabel(to, lang), code: receipt,
  }).slice(0, SHARE_LIMIT);

  return {
    kind: "case", lang, title, coversFrom: from, coversTo: to, lastReceipt: receipt,
    model: { asOf: t(lang, "caseAsOf", { date: dayLabel(todayIST(now), lang) }), note: null,
      pages: [{ lang, heading: title, blocks }], footer: t(lang, "printFooter"), share, integrity },
  };
}
