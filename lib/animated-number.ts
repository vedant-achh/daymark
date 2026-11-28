import type { SpringOptions } from "motion";
import { rupees } from "./engine/money.ts";

// What an AnimatedNumber shows: a plain count, or money in integer paise as the engine holds it.
export type NumberUnit = "count" | "paise";

// The one spring every AnimatedNumber rolls on. No bounce makes motion's spring critically damped, so a number never
// passes the value it's heading for, and it looks settled in about a quarter of a second.
export const NUMBER_SPRING = { bounce: 0, visualDuration: 0.25 } satisfies SpringOptions;

// The text for one frame. Money prints through rupees(), so the settled text matches the record's; a count rounds to
// a whole number in the worker's locale.
export function numberText(unit: NumberUnit, locale: string): (value: number) => string {
  if (unit === "paise") return (value) => rupees(Math.round(value));
  const format = new Intl.NumberFormat(locale);
  return (value) => format.format(Math.round(value));
}
