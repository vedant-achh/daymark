import { t } from "../i18n.ts";
import type { BaseBody, Entry, EntryBody, Employer, Lang, MoneyEntry, RecordView, Work } from "./types.ts";
import { addDays, datesFrom } from "./dates.ts";
import { rupees } from "./money.ts";
import { normalize } from "./text.ts";

export type InEffect = { seq: number; body: BaseBody; entry: Entry };

// The base body an entry carries: itself, or a fix's replacement. A removal carries none.
export const carried = (body: EntryBody): BaseBody | null =>
  body.kind === "removal" ? null : body.kind === "fix" ? body.body : body;

export function inEffect(entries: Entry[]): InEffect[] {
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);
  const bySeq = new Map(sorted.map((e) => [e.seq, e]));
  const live = new Map<number, InEffect>();
  const add = (entry: Entry) => {
    const body = carried(entry.body);
    if (body) live.set(entry.seq, { seq: entry.seq, body, entry });
  };
  for (const entry of sorted) {
    const { body } = entry;
    if (body.kind === "fix") live.delete(body.of);
    if (body.kind === "removal") {
      const target = bySeq.get(body.of);
      if (target?.body.kind === "removal") {
        const back = bySeq.get(target.body.of);
        if (back) add(back);
      } else live.delete(body.of);
    } else add(entry);
  }
  return [...live.values()].sort((a, b) => a.seq - b.seq);
}

export type RatePeriod = { ratePaise: number; from: string; to: string; fullDays: number; halfDays: number; paise: number };
export type Balance = { employerId: string; workedPaise: number; overtimePaise: number; paidPaise: number;
  advancePaise: number; deductionPaise: number; owedPaise: number; fullDays: number; halfDays: number;
  earnedPaise: number; platformDays: number; ratePaise: number | null;
  lastPayment: { date: string; amountPaise: number } | null; periods: RatePeriod[] };

// A day's pay at its own rate: the whole rate for a full day, half of it, rounded, for a half day. Overtime isn't in
// it; the balances count overtime on its own.
export const dayPay = (w: Work) => (w.part === "full" ? w.ratePaise : Math.round(w.ratePaise / 2));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const distinct = (xs: string[]) => [...new Set(xs)].sort();
const byDateThenSeq = (a: InEffect, b: InEffect) =>
  (a.body as { date: string }).date < (b.body as { date: string }).date ? -1
    : (a.body as { date: string }).date > (b.body as { date: string }).date ? 1 : a.seq - b.seq;

// Own days only: a work body with `person` set belongs to someone else.
function ownWork(live: InEffect[]): Array<InEffect & { body: Work }> {
  return live.filter((x): x is InEffect & { body: Work } => x.body.kind === "work" && x.body.person === undefined);
}

function periodsOf(days: Array<InEffect & { body: Work }>): RatePeriod[] {
  const periods: RatePeriod[] = [];
  for (const { body } of days) {
    let p = periods.at(-1);
    if (!p || p.ratePaise !== body.ratePaise) {
      p = { ratePaise: body.ratePaise, from: body.date, to: body.date, fullDays: 0, halfDays: 0, paise: 0 };
      periods.push(p);
    }
    p.to = body.date;
    p.paise += dayPay(body);
    if (body.part === "full") p.fullDays++;
    else p.halfDays++;
  }
  return periods;
}

function balanceOf(employerId: string, live: InEffect[]): Balance {
  const here = live.filter((x) => x.body.employerId === employerId);
  const days = ownWork(here).sort(byDateThenSeq);
  const money = (kind: MoneyEntry["kind"]) =>
    here.filter((x): x is InEffect & { body: MoneyEntry } => x.body.kind === kind);
  const payments = money("payment").sort(byDateThenSeq);
  const platform = here.flatMap((x) => (x.body.kind === "platform_day" ? [x.body] : []));
  const workedPaise = sum(days.map((x) => dayPay(x.body)));
  const overtimePaise = sum(days.map((x) => x.body.overtimePaise ?? 0));
  const total = (kind: MoneyEntry["kind"]) => sum(money(kind).map((x) => x.body.amountPaise));
  const paidPaise = total("payment");
  const advancePaise = total("advance");
  const deductionPaise = total("deduction");
  const last = payments.at(-1)?.body;
  return {
    employerId, workedPaise, overtimePaise, paidPaise, advancePaise, deductionPaise,
    owedPaise: workedPaise + overtimePaise - paidPaise - advancePaise - deductionPaise,
    fullDays: days.filter((x) => x.body.part === "full").length,
    halfDays: days.filter((x) => x.body.part === "half").length,
    earnedPaise: sum(platform.map((p) => p.earnedPaise ?? 0)),
    platformDays: distinct(platform.map((p) => p.date)).length,
    ratePaise: days.at(-1)?.body.ratePaise ?? null,
    lastPayment: last ? { date: last.date, amountPaise: last.amountPaise } : null,
    periods: periodsOf(days),
  };
}

export function balances(view: RecordView): { byEmployer: Balance[]; totalOwedPaise: number } {
  const live = inEffect(view.entries);
  const byEmployer = view.employers.map((e) => balanceOf(e.id, live));
  return { byEmployer, totalOwedPaise: sum(byEmployer.map((b) => b.owedPaise)) };
}

// A period's days, as in "23 पूरे दिन, 1 आधा दिन".
export const daysOf = (lang: Lang, { fullDays, halfDays }: Pick<RatePeriod, "fullDays" | "halfDays">): string =>
  [fullDays > 0 && t(lang, "fullDays", { count: fullDays }), halfDays > 0 && t(lang, "halfDays", { count: halfDays })]
    .filter(Boolean).join(", ");

// "How this was worked out", in words: one line per rate (with overtime), what was taken off, and the owed line. The
// employer screen and the agent's balance card show these same lines.
export type BreakdownLines = { work: string[]; takenOff: string[]; owed: string };
export function breakdownLines(balance: Balance, lang: Lang): BreakdownLines {
  const owed = balance.owedPaise;
  return {
    work: [
      ...balance.periods.map((p) => t(lang, "periodLine", { days: daysOf(lang, p), rate: rupees(p.ratePaise), amount: rupees(p.paise) })),
      ...(balance.overtimePaise > 0 ? [t(lang, "overtimeLine", { amount: rupees(balance.overtimePaise) })] : []),
    ],
    takenOff: [
      balance.paidPaise > 0 && t(lang, "paidLine", { amount: rupees(balance.paidPaise) }),
      balance.advancePaise > 0 && t(lang, "advanceLine", { amount: rupees(balance.advancePaise) }),
      balance.deductionPaise > 0 && t(lang, "deductionLine", { amount: rupees(balance.deductionPaise) }),
    ].filter((line): line is string => typeof line === "string"),
    owed: owed === 0 ? t(lang, "settled")
      : owed > 0 ? `${rupees(owed)} ${t(lang, "owed")}` : `${rupees(-owed)} ${t(lang, "moreThanOwed")}`,
  };
}

// Each employer's balance in the order Home and the employers screen list them: those who owe money first, the most
// first, then the rest by the latest day the worker worked for them, newest first. Ties keep the record's order.
export function orderedBalances(view: RecordView): Balance[] {
  const latest = new Map<string, string>();
  for (const { body } of inEffect(view.entries)) {
    const own = body.kind === "platform_day" || (body.kind === "work" && body.person === undefined);
    if (own && body.date > (latest.get(body.employerId) ?? "")) latest.set(body.employerId, body.date);
  }
  const owed = (b: Balance) => Math.max(b.owedPaise, 0);
  const newer = (a: Balance, b: Balance) => {
    const [x, y] = [latest.get(a.employerId) ?? "", latest.get(b.employerId) ?? ""];
    return x === y ? 0 : x > y ? -1 : 1;
  };
  return balances(view).byEmployer.toSorted((a, b) => owed(b) - owed(a) || newer(a, b));
}

// What the boards count up to. A screen states a count against its number and never says what follows from it (§9).
export const BOARD_NEED = 90; // days at construction employers in the 12 months before a date
export const BOARD_AGES = { min: 18, max: 60 }; // the ages, in whole years, a construction board registers
export const PLATFORM_NEED = 90; // days on one platform in a financial year
export const PLATFORMS_NEED = 120; // days across all platforms in a financial year

export function boardDays(view: RecordView, asOf: string): { count: number; from: string; to: string;
  dates: string[]; halfDayDates: string[]; notCounted: Array<{ employerId: string; days: number }> } {
  const from = addDays(asOf, -365);
  const kindOf = new Map(view.employers.map((e) => [e.id, e.kind]));
  const inWindow = ownWork(inEffect(view.entries)).filter((x) => x.body.date >= from && x.body.date <= asOf);
  const counted = inWindow.filter((x) => kindOf.get(x.body.employerId) === "construction");
  const dates = distinct(counted.map((x) => x.body.date));
  const halfDayDates = dates.filter((d) => counted.every((x) => x.body.date !== d || x.body.part === "half"));
  const notCounted = view.employers
    .filter((e) => e.kind === "other")
    .map((e) => ({ employerId: e.id, days: distinct(inWindow.filter((x) => x.body.employerId === e.id).map((x) => x.body.date)).length }))
    .filter((e) => e.days > 0);
  return { count: dates.length, from, to: asOf, dates, halfDayDates, notCounted };
}

export function aggregatorDays(view: RecordView, fy: { start: string; end: string }):
  { perEmployer: Array<{ employerId: string; days: number }>; total: number; enough: boolean } {
  const live = inEffect(view.entries).flatMap((x) => (x.body.kind === "platform_day" ? [x.body] : []));
  const perEmployer = view.employers
    .filter((e) => e.kind === "platform")
    .map((e) => ({
      employerId: e.id,
      days: distinct(live.filter((d) => d.employerId === e.id && d.date >= fy.start && d.date <= fy.end).map((d) => d.date)).length,
    }));
  const total = sum(perEmployer.map((p) => p.days));
  return { perEmployer, total, enough: total >= PLATFORMS_NEED || perEmployer.some((p) => p.days >= PLATFORM_NEED) };
}

export type DayMark = { date: string; mark: "full" | "half" | "none" | "future" };
// Which days a strip marks: one employer's, or those at one kind of employer, the days its line counts.
type MarksOf = { employerId?: string; kind?: Employer["kind"] };

// A mark for each date from `from` to `to`, both included. A co-worker's day isn't the worker's own, so it marks
// nothing.
export function dayMarks(view: RecordView, from: string, to: string, today: string, only: MarksOf = {}): DayMark[] {
  const kindOf = new Map(view.employers.map((e) => [e.id, e.kind]));
  const live = inEffect(view.entries)
    .map((x) => x.body)
    .filter((b) => (only.employerId === undefined || b.employerId === only.employerId)
      && (only.kind === undefined || kindOf.get(b.employerId) === only.kind)
      && !(b.kind === "work" && b.person !== undefined));
  return datesFrom(from, to).map((date) => {
    if (date > today) return { date, mark: "future" };
    const that = live.filter((b) => b.date === date);
    const full = that.some((b) => b.kind === "platform_day" || (b.kind === "work" && b.part === "full"));
    const half = that.some((b) => b.kind === "work" && b.part === "half");
    return { date, mark: full ? "full" : half ? "half" : "none" };
  });
}

export function monthMarks(view: RecordView, month: string, today: string, only: MarksOf = {}): DayMark[] {
  const [year, mon] = month.split("-").map(Number);
  if (year === undefined || mon === undefined) throw new Error(`monthMarks: month "${month}" is not YYYY-MM`);
  const last = `${month}-${String(new Date(Date.UTC(year, mon, 0)).getUTCDate()).padStart(2, "0")}`;
  return dayMarks(view, `${month}-01`, last, today, only);
}

export type LogFilter = { employerId?: string; kind?: BaseBody["kind"]; month?: string; q?: string };
export type LogRow = { entry: Entry; body: BaseBody; state: "in_effect" | "fixed" | "removed";
  fixedBy?: number; removedReason?: string };

export function filterLog(view: RecordView, f: LogFilter): LogRow[] {
  const live = new Set(inEffect(view.entries).map((x) => x.seq));
  const removals = view.entries.flatMap((e) => (e.body.kind === "removal" ? [{ seq: e.seq, of: e.body.of, reason: e.body.reason }] : []));
  // A removal is in force until a later removal of it takes it out.
  const inForce = (r: { seq: number }): boolean => !removals.some((o) => o.of === r.seq && inForce(o));
  const employers = new Map<string, Employer>(view.employers.map((e) => [e.id, e]));
  const q = normalize(f.q ?? "");

  const rowOf = (entry: Entry): LogRow | null => {
    const body = carried(entry.body);
    if (!body) return null;
    if (live.has(entry.seq)) return { entry, body, state: "in_effect" };
    const fix = view.entries.find((e) => e.body.kind === "fix" && e.body.of === entry.seq);
    if (fix) return { entry, body, state: "fixed", fixedBy: fix.seq };
    const removal = removals.find((r) => r.of === entry.seq && inForce(r));
    return { entry, body, state: "removed", removedReason: removal?.reason };
  };
  const matches = ({ entry, body }: LogRow) => {
    if (f.employerId !== undefined && body.employerId !== f.employerId) return false;
    if (f.kind !== undefined && body.kind !== f.kind) return false;
    if (f.month !== undefined && !body.date.startsWith(f.month)) return false;
    if (!q) return true;
    const employer = employers.get(body.employerId);
    return [employer?.name, ...(employer?.aliases ?? []), body.note, entry.transcript]
      .some((text) => text !== undefined && text !== null && normalize(text).includes(q));
  };
  return view.entries
    .map(rowOf)
    .filter((r): r is LogRow => r !== null && matches(r))
    .sort((a, b) => (a.body.date === b.body.date ? b.entry.seq - a.entry.seq : a.body.date < b.body.date ? 1 : -1));
}
