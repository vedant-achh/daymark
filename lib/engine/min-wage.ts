import { t } from "../i18n.ts";
import { addDays, todayIST } from "./dates.ts";
import { LOCALE } from "./languages.ts";
import { rupees } from "./money.ts";
import { dayPay, inEffect } from "./projections.ts";
import type { Lang, RecordView } from "./types.ts";

export const SKILLS = ["unskilled", "semiskilled", "skilled"] as const;
export type Skill = (typeof SKILLS)[number];
export const isSkill = (value: unknown): value is Skill => SKILLS.some((s) => s === value);

// The notified minimum wage per day, in paise, by state. Only a state with an order read on an official .gov.in page is
// here, and the app shows nothing for any other. Delhi: the Labour Department's order of 15/04/2025, in force from
// 01/04/2025, for all scheduled employments. The monthly rates it gives are Rs 18,456, 20,371 and 22,411; the per day
// column is the order's own (docs/research/domain-rules.md section 4). The page lists no later order. Its title and the
// PDF's text show different file numbers (211-241 and 911-941), so no number is kept here.
export const MIN_WAGE = {
  DL: {
    from: "2025-04-01", orderDate: "2025-04-15", checkedOn: "2026-11-29",
    listUrl: "https://labour.delhi.gov.in/labour/current-minimum-wage-rate",
    orderUrl: "https://labour.delhi.gov.in/sites/default/files/Labour/generic_multiple_files/da15april2025.pdf",
    dayPaise: { unskilled: 710_00, semiskilled: 784_00, skilled: 862_00 } satisfies Record<Skill, number>,
  },
} as const;
type Notified = (typeof MIN_WAGE)["DL"];

// VDA moves every 1 April and 1 October and states publish late, so an order whose start is over 7 months old is labelled
// as possibly out of date (domain-rules.md section 4).
const STALE_AFTER_DAYS = 213;

export type MinWageCheck = {
  skill: Skill; minPaise: number; order: Notified; stale: boolean;
  // The employer's latest day rate, or null with no work day. `gapPaise` is the minimum less that rate, so zero or below
  // means the rate meets it.
  ratePaise: number | null; gapPaise: number | null;
  // Over this employer's own days on or after the order's start: how many (a half day counts half), and the total the
  // pay fell short of the minimum, with a half day measured against half of it.
  days: number; shortfallPaise: number;
};

// One employer's day rate against the notified minimum for the worker's level in their state. Null where the state has
// no verified order. Every figure is counted here, never by a model.
export function minWageCheck(view: RecordView, employerId: string, skill: Skill, state: string, now: Date): MinWageCheck | null {
  const order = (MIN_WAGE as Record<string, Notified | undefined>)[state];
  if (!order) return null;
  const minPaise = order.dayPaise[skill];
  let latest: { date: string; seq: number; ratePaise: number } | null = null;
  let days = 0;
  let shortfallPaise = 0;
  for (const { seq, body } of inEffect(view.entries)) {
    if (body.kind !== "work" || body.person !== undefined || body.employerId !== employerId) continue;
    if (!latest || body.date > latest.date || (body.date === latest.date && seq > latest.seq)) latest = { date: body.date, seq, ratePaise: body.ratePaise };
    if (body.date < order.from) continue;
    days += body.part === "full" ? 1 : 0.5;
    shortfallPaise += Math.max(0, (body.part === "full" ? minPaise : Math.round(minPaise / 2)) - dayPay(body));
  }
  return {
    skill, minPaise, order, stale: todayIST(now) > addDays(order.from, STALE_AFTER_DAYS),
    ratePaise: latest?.ratePaise ?? null, gapPaise: latest ? minPaise - latest.ratePaise : null, days, shortfallPaise,
  };
}

// "1 अप्रैल 2025": the year stays, since an order's date needs it.
const dayLabel = (date: string, lang: Lang): string =>
  new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(Date.parse(`${date}T00:00:00Z`)).replaceAll("॰", "");

export const skillLabel = (lang: Lang, skill: Skill): string => t(lang, `mwLevel_${skill}`);

// The check as calm sentences: the notified rate with its order and date, then the worker's rate, then the total. The rate
// sentence and the total are left out when there is no work day to compare.
export function minWageLines(lang: Lang, check: MinWageCheck, employer: string): { head: string; rate: string | null; total: string | null; stale: string | null } {
  const { order } = check;
  const rate = check.ratePaise === null || check.gapPaise === null ? null
    : check.gapPaise > 0 ? t(lang, "mwBelow", { employer, rate: rupees(check.ratePaise), gap: rupees(check.gapPaise) })
      : t(lang, "mwMeets", { employer, rate: rupees(check.ratePaise) });
  return {
    head: t(lang, "mwHead", { level: t(lang, `mwWord_${check.skill}`), min: rupees(check.minPaise), date: dayLabel(order.from, lang) }),
    rate,
    total: check.days > 0 && check.shortfallPaise > 0
      ? t(lang, "mwTotal", { from: dayLabel(order.from, lang), days: check.days, amount: rupees(check.shortfallPaise) }) : null,
    stale: check.stale ? t(lang, "mwStale", { date: dayLabel(order.orderDate, lang) }) : null,
  };
}
