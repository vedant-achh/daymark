import type { CountDays } from "../../engine/count-days.ts";
import { dateLabel, daysBetween, mondayOf } from "../../engine/dates.ts";
import { rupees } from "../../engine/money.ts";
import { balances, breakdownLines, carried, dayMarks, dayPay, inEffect, PLATFORM_NEED, PLATFORMS_NEED } from "../../engine/projections.ts";
import type { InEffect } from "../../engine/projections.ts";
import { normalize } from "../../engine/text.ts";
import type { BaseBody, Employer, Entry, Lang, RecordView } from "../../engine/types.ts";
import { dayPart, screenLang, t } from "../../i18n.ts";
import type { AnswerCard, AnswerChip, Receipt } from "../answers.ts";
import { balanceSay, screenPath } from "./balance.ts";

const receipt = (e: Entry): Receipt => ({ code: e.hash.slice(0, 8), seq: e.seq });
const byNewest = (a: InEffect, b: InEffect) => (a.body.date === b.body.date ? b.seq - a.seq : a.body.date < b.body.date ? 1 : -1);
const enc = encodeURIComponent;
const MOST_ROWS = 10;

function amountOf(body: BaseBody): number | null {
  return body.kind === "work" ? dayPay(body) + (body.overtimePaise ?? 0) : body.kind === "platform_day" ? (body.earnedPaise ?? null) : body.amountPaise;
}

// One entry as a line: "बुध, 25 नवंबर, पूरा दिन: ₹700", led by the employer's name when the card spans employers.
function entryText(body: BaseBody, lang: Lang, employer?: string): string {
  const what = body.kind === "work" ? dayPart(lang, body) : t(lang, `kind_${body.kind}`);
  const amount = amountOf(body);
  return `${employer ? `${employer}, ` : ""}${dateLabel(body.date, screenLang(lang))}, ${what}${amount === null ? "" : `: ${rupees(amount)}`}`;
}

// The balance card, for one employer or all of them. Null for a platform (it has earnings, not a balance), for an unknown
// employer and for a worker with no employers. Every number cites the entries behind it: each day worked, payment,
// advance and deduction.
export function balanceCard(view: RecordView, employerId: string | null, now: Date, lang: Lang): AnswerCard | null {
  const employer = view.employers.find((e) => e.id === employerId);
  if (employerId === null ? view.employers.length === 0 : !employer || employer.kind === "platform") return null;
  const { say } = balanceSay(view, employerId, now, lang);
  const screen = screenLang(lang);
  const own = new Set(view.employers.filter((e) => e.kind !== "platform" && (employerId === null || e.id === employerId)).map((e) => e.id));
  const live = inEffect(view.entries).filter((x) => own.has(x.body.employerId)
    && (x.body.kind === "work" ? x.body.person === undefined : x.body.kind !== "platform_day")).sort(byNewest);
  const sums = balances(view).byEmployer.filter((b) => own.has(b.employerId));
  const one = employer ? sums[0] : undefined;
  const lines = one ? breakdownLines(one, lang).work
    : sums.filter((b) => b.owedPaise > 0).map((b) => `${nameOf(view, b.employerId)}: ${rupees(b.owedPaise)}`);
  const takenOff = sums.reduce((total, b) => total + b.paidPaise + b.advancePaise + b.deductionPaise, 0);
  const last = sums.flatMap((b) => (b.lastPayment ? [b.lastPayment] : [])).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const owedPaise = sums.reduce((total, b) => total + b.owedPaise, 0);
  const id = employer?.id;
  return {
    id: `balance-${crypto.randomUUID()}`, lang, kind: "balance", tag: "record", say,
    title: employer?.name ?? t(lang, "agentLookTitleAll"),
    owed: one ? breakdownLines(one, lang).owed : `${rupees(Math.max(owedPaise, 0))} ${t(lang, "owed")}`,
    lines, paid: takenOff > 0 ? t(lang, "agentLookPaidTotal", { amount: rupees(takenOff) }) : null,
    last: last ? t(lang, "agentLookLastLine", { date: dateLabel(last.date, screen), amount: rupees(last.amountPaise) }) : null,
    receipts: live.map((x) => receipt(x.entry)),
    how: live.map((x) => ({ text: entryText(x.body, lang, employer ? undefined : nameOf(view, x.body.employerId)), receipt: receipt(x.entry) })),
    chips: id === undefined ? [{ label: t(lang, "seeInLog"), path: "/log" }] : [
      { label: employer?.name ?? "", path: screenPath("employer", id) ?? "/employers" },
      { label: t(lang, "agentLookChipSettled"), path: screenPath("employer", id, "settlement") ?? "/employers" },
      { label: t(lang, "seeInLog"), path: `/log?employer=${enc(id)}` },
    ],
    more: id === undefined ? "/log" : `/log?employer=${enc(id)}`,
  };
}

const nameOf = (view: RecordView, id: string): string => view.employers.find((e) => e.id === id)?.name ?? "";

// Days worked this week or this month, as the count card shows them: against the days the period has had so far.
export type PeriodCount = { kind: "week" | "month"; count: number; of: number; from: string; to: string; say: string };
export function periodCount(view: RecordView, scope: "week" | "month", today: string, lang: Lang): PeriodCount {
  const from = scope === "week" ? mondayOf(today) : `${today.slice(0, 7)}-01`;
  const count = dayMarks(view, from, today, today).filter((d) => d.mark === "full" || d.mark === "half").length;
  return { kind: scope, count, of: daysBetween(from, today) + 1, from, to: today,
    say: t(lang, scope === "week" ? "agentLookWeek" : "agentLookMonth", { count }) };
}

export type DayCounts = CountDays | PeriodCount;

// The entries a count is made of: days worked at the employers it counts, within its dates, newest first.
function countReceipts(view: RecordView, counts: DayCounts): Receipt[] {
  const [from, to]: [string, string] = counts.kind === "gig" ? [counts.fy.start, counts.fy.end] : [counts.from, counts.to];
  const kinds = new Map(view.employers.map((e) => [e.id, e.kind]));
  const counted = ({ body }: InEffect): boolean => {
    const ownWork = body.kind === "work" && body.person === undefined;
    if (counts.kind === "board") return ownWork && kinds.get(body.employerId) === "construction";
    return counts.kind === "gig" ? body.kind === "platform_day" : ownWork || body.kind === "platform_day";
  };
  return inEffect(view.entries).filter((x) => x.body.date >= from && x.body.date <= to && counted(x))
    .sort(byNewest).map((x) => receipt(x.entry));
}

// The count card: the days against what's needed, and for the gig pack a row for each platform. `renews` stays null: the
// rule's renewal date isn't sourced yet, and a card never states one it can't cite.
export function countCard(counts: DayCounts, lang: Lang, view?: RecordView): AnswerCard {
  const receipts = view ? countReceipts(view, counts) : [];
  const log: AnswerChip = { label: t(lang, "agentLookChipLog"), path: "/log" };
  const base = { id: `count-${crypto.randomUUID()}`, lang, tag: "record" as const, say: counts.say, kind: "count" as const,
    renews: null, receipts, more: "/log" };
  if (counts.kind === "board") {
    return { ...base, title: t(lang, "agentLookTitleBoard"), count: counts.count, need: counts.need, platforms: [],
      left: counts.count < counts.need ? t(lang, "agentLookLeft", { count: counts.need - counts.count }) : null,
      chips: [{ label: t(lang, "agentLookChipBoard"), path: "/board" }, { label: t(lang, "agentLookChipPack"), path: "/board/pack" }] };
  }
  if (counts.kind === "gig") {
    return { ...base, title: t(lang, "agentLookTitleGig"), count: counts.thisYear.total, need: PLATFORMS_NEED, left: null,
      platforms: counts.thisYear.perEmployer.map((p) => ({ name: p.name, days: p.days, need: PLATFORM_NEED })), chips: [log] };
  }
  return { ...base, title: t(lang, counts.kind === "week" ? "agentLookTitleWeek" : "agentLookTitleMonth"), count: counts.count,
    need: counts.of, left: null, platforms: [], chips: [log] };
}

// Where "see all" goes: the Log, narrowed the way the search was.
export function logPathOf(f: EntryFilter): string {
  const params = new URLSearchParams();
  if (f.employerId) params.set("employer", f.employerId);
  if (f.kind) params.set("kind", f.kind);
  if (f.words) params.set("q", f.words.trim().slice(0, 80));
  const query = params.toString();
  return query === "" ? "/log" : `/log?${query}`;
}

export type EntryFilter = { employerId?: string; from?: string; to?: string; kind?: BaseBody["kind"]; words?: string };

// Up to 10 entries in effect that match, newest first. A fix stands in for the entry it replaced.
export function findEntries(view: RecordView, f: EntryFilter): InEffect[] {
  const words = normalize(f.words ?? "");
  const employers = new Map<string, Employer>(view.employers.map((e) => [e.id, e]));
  return inEffect(view.entries).filter(({ body, entry }) => {
    if (f.employerId !== undefined && body.employerId !== f.employerId) return false;
    if (f.kind !== undefined && body.kind !== f.kind) return false;
    if (f.from !== undefined && body.date < f.from) return false;
    if (f.to !== undefined && body.date > f.to) return false;
    if (words === "") return true;
    const employer = employers.get(body.employerId);
    return [employer?.name, ...(employer?.aliases ?? []), body.note, body.kind === "work" ? body.person : undefined, entry.transcript]
      .some((text) => typeof text === "string" && normalize(text).includes(words));
  }).sort(byNewest).slice(0, MOST_ROWS);
}

// An entry in the fields prepare_fix takes, so a fix can restate the whole entry. Amounts are in rupees under `_rupees`
// keys, the names the item takes. Record text (a note, a person) rides only in its own field.
export function entryFields(x: InEffect): Record<string, unknown> {
  const { body } = x;
  const rupee = (paise: number | undefined) => (paise === undefined ? undefined : paise / 100);
  return { seq: x.seq, kind: body.kind, employer_id: body.employerId, date: body.date, note: body.note,
    ...(body.kind === "work" ? { part: body.part, hours: body.hours, rate_rupees: rupee(body.ratePaise),
      overtime_rupees: rupee(body.overtimePaise), person: body.person }
      : body.kind === "platform_day" ? { earned_rupees: rupee(body.earnedPaise) } : { amount_rupees: rupee(body.amountPaise) }) };
}

// The entries card: up to 10 rows, newest first, each with its receipt. Rows name the employer when `employers` is given.
export function entriesCard(entries: Entry[], lang: Lang, employers: readonly Employer[] = [], more = "/log"): AnswerCard {
  const rows = entries.flatMap((entry) => {
    const body = carried(entry.body);
    return body ? [{ entry, body }] : [];
  }).sort((a, b) => (a.body.date === b.body.date ? b.entry.seq - a.entry.seq : a.body.date < b.body.date ? 1 : -1)).slice(0, MOST_ROWS);
  return { id: `entries-${crypto.randomUUID()}`, lang, kind: "entries", tag: "record", title: t(lang, "agentLookTitleEntries"),
    say: rows.length > 0 ? t(lang, "agentLookEntries", { count: rows.length }) : t(lang, "agentLookNoEntries"),
    rows: rows.map(({ entry, body }) => ({ text: entryText(body, lang, employers.find((e) => e.id === body.employerId)?.name),
      receipt: receipt(entry) })),
    chips: [{ label: t(lang, "agentLookChipAll"), path: more }], more };
}
