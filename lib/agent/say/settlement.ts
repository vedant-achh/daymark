import { dateLabel, rangePhrase, todayIST, whenPhrase } from "../../engine/dates.ts";
import { spokenRupees } from "../../engine/money.ts";
import { balances, dayPay, inEffect } from "../../engine/projections.ts";
import type { Lang, RecordView } from "../../engine/types.ts";
import { screenLang, t } from "../../i18n.ts";

// What the worker is owed when they say the account is settled: the amount, the unpaid days, the question about a
// missed payment and the gap, in the worker's words. `days` is for the screen, `gap` is for the voice.
export type Settlement = { owedPaise: number; days: string[]; askMissed: string; gap: string };

// More unpaid days than this are named as one range, so the agent doesn't read out a month of dates.
const MOST_DAYS_NAMED = 6;

function dayWords(dates: string[], today: string, lang: Lang, spoken: boolean): string[] {
  const first = dates[0];
  const last = dates.at(-1);
  if (first === undefined || last === undefined) return [];
  if (dates.length > MOST_DAYS_NAMED) return [rangePhrase(first, last, lang, spoken)];
  return dates.map((date) => (spoken ? whenPhrase(date, today, lang, true) : dateLabel(date, lang)));
}

// The settlement check for one employer, or null when nothing is owed. What was paid, advanced or deducted covers the
// oldest days first, and the days it doesn't reach are the gap's days. A day it covers only in part is one of them.
export function settlementOf(view: RecordView, employerId: string, now: Date, lang: Lang): Settlement | null {
  const balance = balances(view).byEmployer.find((b) => b.employerId === employerId);
  const employer = view.employers.find((e) => e.id === employerId);
  if (!balance || !employer || balance.owedPaise <= 0) return null;

  // The worker's own days at this employer, oldest first. The record's order breaks ties within a date.
  const pays = inEffect(view.entries)
    .flatMap(({ body }) => (body.kind === "work" && body.person === undefined && body.employerId === employerId
      ? [{ date: body.date, paise: dayPay(body) + (body.overtimePaise ?? 0) }] : []))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let covered = pays.reduce((total, day) => total + day.paise, 0) - balance.owedPaise;
  const unpaid = new Set<string>();
  for (const day of pays) {
    if (unpaid.size === 0 && covered >= day.paise) covered -= day.paise;
    else unpaid.add(day.date);
  }

  const screen = screenLang(lang);
  const today = todayIST(now);
  const dates = [...unpaid];
  return {
    owedPaise: balance.owedPaise,
    days: dayWords(dates, today, screen, false),
    askMissed: t(lang, "agentSettlementAsk", { name: employer.name }),
    gap: t(lang, "agentSettlementGap", { name: employer.name, amount: spokenRupees(balance.owedPaise, screen),
      days: dayWords(dates, today, screen, true).join(", ") }),
  };
}
