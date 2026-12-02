import { dateLabel, rangePhrase, todayIST, whenPhrase } from "../../engine/dates.ts";
import { spokenRupees } from "../../engine/money.ts";
import { pendingMoney } from "../../engine/pending.ts";
import { balances } from "../../engine/projections.ts";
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
// oldest days first (lib/engine/pending.ts), and the days it doesn't reach are the gap's days.
export function settlementOf(view: RecordView, employerId: string, now: Date, lang: Lang): Settlement | null {
  const balance = balances(view).byEmployer.find((b) => b.employerId === employerId);
  const employer = view.employers.find((e) => e.id === employerId);
  if (!balance || !employer || balance.owedPaise <= 0) return null;

  // The days the payments don't reach, oldest first. A day paid only in part is one of them.
  const unpaid = new Set(pendingMoney(view, employerId, todayIST(now))?.days.filter((d) => d.state !== "paid").map((d) => d.date));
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
