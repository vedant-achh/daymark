import type { Lang } from "./types.ts";
import { numberWords } from "./money.ts";

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;
const LOCALE = { hi: "hi-IN", en: "en-IN", ta: "ta-IN" } as const;

// Dates are "YYYY-MM-DD" and handled as UTC midnight, so no offset can move a day.
const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function todayIST(now: Date): string {
  return toDate(now.getTime() + IST_OFFSET_MS);
}

export function addDays(date: string, n: number): string {
  return toDate(toMs(date) + n * DAY_MS);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toMs(b) - toMs(a)) / DAY_MS);
}

export function datesFrom(from: string, to: string): string[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
}

export function fyOf(date: string): { start: string; end: string } {
  const year = Number(date.slice(0, 4));
  const start = Number(date.slice(5, 7)) >= 4 ? year : year - 1;
  return { start: `${start}-04-01`, end: `${start + 1}-03-31` };
}

function dateParts(date: string, lang: Lang) {
  const format = new Intl.DateTimeFormat(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return format.formatToParts(toMs(date));
}

export function dateLabel(date: string, lang: Lang): string {
  return dateParts(date, lang).map((p) => p.value).join("");
}

export function whenPhrase(date: string, today: string, lang: Lang, spoken: boolean): string {
  const ago = daysBetween(date, today);
  if (ago >= 0 && ago <= 2) return new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: "auto" }).format(-ago, "day");
  const label = dateParts(date, lang)
    .map((p) => (spoken && lang === "hi" && p.type === "day" ? numberWords(Number(p.value), "hi") : p.value))
    .join("");
  return lang === "hi" ? `${label} को` : lang === "en" ? `on ${label}` : label;
}
