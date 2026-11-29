import { wholeYears } from "./board-pack.ts";
import { addDays } from "./dates.ts";
import { rupees } from "./money.ts";
import { BOARD_AGES, BOARD_NEED, dayPay, inEffect } from "./projections.ts";
import type { RecordView } from "./types.ts";

export type Mark = "met" | "not_met" | "unknown";
export type SchemeId = "board" | "eshram" | "pmsym";
export type ConditionId = "board_days" | "board_age" | "eshram_age" | "eshram_fund" | "eshram_tax" | "pmsym_age"
  | "pmsym_income" | "pmsym_fund" | "pmsym_tax";
export type Condition = { id: ConditionId; mark: Mark; value: string | null };

// Where each condition comes from: a line in docs/research/domain-rules.md, section 2 for the board and section 5 for
// the two schemes. A condition with no line here can't be added.
export const CITES = {
  board_days: 39, board_age: 39,
  eshram_age: 127, eshram_fund: 127, eshram_tax: 127,
  pmsym_age: 134, pmsym_income: 134, pmsym_fund: 134, pmsym_tax: 134,
} as const satisfies Record<ConditionId, number>;

export const PMSYM_INCOME_MAX_PAISE = 15_000 * 100;
const ESHRAM_MIN_AGE = 16;
const PMSYM_AGES = { min: 18, max: 40 };

// The worker's age in whole years on `today`, or null with no date of birth.
export const ageOf = (dob: string | null, today: string): number | null => (dob === null ? null : wholeYears(dob, today));

const within = (age: number | null, min: number, max: number | null): Mark =>
  age === null ? "unknown" : age >= min && (max === null || age <= max) ? "met" : "not_met";

// What the worker's own work and apps earned in the last full calendar month, in paise. Null when the record has no
// entry for that month, since nothing was earned or nothing was written, and the record can't say which.
export function lastMonthEarned(view: RecordView, today: string): number | null {
  const thisMonth = `${today.slice(0, 7)}-01`;
  const to = addDays(thisMonth, -1);
  const from = `${to.slice(0, 7)}-01`;
  let total = 0;
  let any = false;
  for (const { body } of inEffect(view.entries)) {
    if (body.date < from || body.date > to) continue;
    if (body.kind === "work" && body.person === undefined) {
      total += dayPay(body) + (body.overtimePaise ?? 0);
      any = true;
    } else if (body.kind === "platform_day") {
      total += body.earnedPaise ?? 0;
      any = true;
    }
  }
  return any ? total : null;
}

// The conditions of e-Shram or PM-SYM against what the record holds. Daymark never asks about EPFO, ESIC, NPS or tax,
// so those stay unknown. Each mark is about one condition: nothing here says whether the worker meets the scheme.
export function schemeConditions(scheme: "eshram" | "pmsym", facts: { age: number | null; lastMonthEarnedPaise: number | null }):
  Condition[] {
  const unknown = (id: ConditionId): Condition => ({ id, mark: "unknown", value: null });
  const age = facts.age === null ? null : String(facts.age);
  if (scheme === "eshram") {
    return [{ id: "eshram_age", mark: within(facts.age, ESHRAM_MIN_AGE, null), value: age }, unknown("eshram_fund"), unknown("eshram_tax")];
  }
  const earned = facts.lastMonthEarnedPaise;
  return [
    { id: "pmsym_age", mark: within(facts.age, PMSYM_AGES.min, PMSYM_AGES.max), value: age },
    { id: "pmsym_income", mark: earned === null ? "unknown" : earned <= PMSYM_INCOME_MAX_PAISE ? "met" : "not_met",
      value: earned === null ? null : rupees(earned) },
    unknown("pmsym_fund"), unknown("pmsym_tax"),
  ];
}

// The board's two conditions: 90 days in the last 12 months at construction employers, and 18 up to 60 years of age.
export function boardConditions(facts: { age: number | null; days: number }): Condition[] {
  return [
    { id: "board_days", mark: facts.days >= BOARD_NEED ? "met" : "not_met", value: String(facts.days) },
    { id: "board_age", mark: within(facts.age, BOARD_AGES.min, BOARD_AGES.max - 1), value: facts.age === null ? null : String(facts.age) },
  ];
}
