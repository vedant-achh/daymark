import { daysBetween } from "./dates.ts";
import { dayPay, inEffect } from "./projections.ts";
import type { MoneyEntry, RecordView, Work } from "./types.ts";

// Money that is still to come, worked out the way the balances work it out and then laid against the days: what was
// paid, advanced or deducted covers the oldest days first. A day it reaches in part is "partly", and a day it doesn't
// reach is "unpaid". Pure code, so the same record always gives the same answer, and every screen that talks about
// pending money (Home, an employer, the Log, the agent) reads this one place.
export type DayState = "paid" | "partly" | "unpaid";
export type PendingDay = {
  seq: number; date: string; paise: number; paidPaise: number; state: DayState;
  waitingDays: number; // whole days from the date to today for a day not fully paid, else 0
};
// One payment, advance or deduction and the days it went against.
export type Credit = {
  seq: number; kind: MoneyEntry["kind"]; date: string; amountPaise: number;
  coveredDates: string[]; leftoverPaise: number; // what no day was left to take
};
export type Pending = {
  employerId: string;
  owedPaise: number; // as the balances say it: negative when the worker was paid more than the days came to
  aheadPaise: number; // paid beyond the days, 0 when nothing is over
  days: PendingDay[]; // the worker's own days here, oldest first
  credits: Credit[]; // payments, advances and deductions in the order they went against the days
  waitingDays: number; // how many days are not fully paid
  oldestWaiting: { date: string; waitingDays: number } | null;
};

const byDateThenSeq = (a: { date: string; seq: number }, b: { date: string; seq: number }) =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq;

// The pending money at one employer, or null for a platform: what a platform pays isn't a wage the worker waits for.
export function pendingMoney(view: RecordView, employerId: string, today: string): Pending | null {
  const employer = view.employers.find((e) => e.id === employerId);
  if (!employer || employer.kind === "platform") return null;
  const live = inEffect(view.entries).filter((x) => x.body.employerId === employerId);

  const days: PendingDay[] = live
    .flatMap(({ seq, body }) => (body.kind === "work" && body.person === undefined
      ? [{ seq, date: body.date, paise: dayPay(body as Work) + ((body as Work).overtimePaise ?? 0) }] : []))
    .sort(byDateThenSeq)
    .map((day) => ({ ...day, paidPaise: 0, state: "unpaid" as DayState, waitingDays: 0 }));
  const credits: Credit[] = live
    .flatMap(({ seq, body }) => (body.kind === "payment" || body.kind === "advance" || body.kind === "deduction"
      ? [{ seq, kind: body.kind, date: body.date, amountPaise: body.amountPaise, coveredDates: [] as string[], leftoverPaise: 0 }] : []))
    .sort(byDateThenSeq);

  // Each credit in turn pays the oldest day that still has something unpaid.
  let at = 0;
  for (const credit of credits) {
    let left = credit.amountPaise;
    for (let day = days[at]; left > 0 && day !== undefined; day = days[at]) {
      const take = Math.min(left, day.paise - day.paidPaise);
      day.paidPaise += take;
      left -= take;
      if (!credit.coveredDates.includes(day.date)) credit.coveredDates.push(day.date);
      if (day.paidPaise === day.paise) at += 1;
    }
    credit.leftoverPaise = left;
  }

  for (const day of days) {
    day.state = day.paidPaise >= day.paise ? "paid" : day.paidPaise > 0 ? "partly" : "unpaid";
    day.waitingDays = day.state === "paid" ? 0 : Math.max(0, daysBetween(day.date, today));
  }
  const owedPaise = days.reduce((sum, d) => sum + d.paise, 0) - credits.reduce((sum, c) => sum + c.amountPaise, 0);
  const waiting = days.filter((d) => d.state !== "paid");
  const oldest = waiting[0];
  return {
    employerId, owedPaise, aheadPaise: Math.max(0, -owedPaise), days, credits,
    waitingDays: waiting.length,
    oldestWaiting: oldest ? { date: oldest.date, waitingDays: oldest.waitingDays } : null,
  };
}

// Across every employer: what is owed in all, how many employers owe, and the longest any day has waited.
export function waitingTotals(view: RecordView, today: string):
  { owedPaise: number; employers: number; longest: { employerId: string; date: string; waitingDays: number } | null } {
  let owedPaise = 0;
  let employers = 0;
  let longest: { employerId: string; date: string; waitingDays: number } | null = null;
  for (const employer of view.employers) {
    const pending = pendingMoney(view, employer.id, today);
    if (!pending || pending.owedPaise <= 0) continue;
    owedPaise += pending.owedPaise;
    employers += 1;
    const oldest = pending.oldestWaiting;
    if (oldest && (longest === null || oldest.waitingDays > longest.waitingDays)) longest = { employerId: employer.id, ...oldest };
  }
  return { owedPaise, employers, longest };
}
