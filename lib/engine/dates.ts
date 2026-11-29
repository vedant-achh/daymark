import { LOCALE } from "./languages.ts";
import type { Lang } from "./types.ts";
import { numberWords } from "./money.ts";
import { fill, rb } from "./rb/index.ts";

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;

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

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export function datesFrom(from: string, to: string): string[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
}

// The Monday that starts the week a date is in.
export function mondayOf(date: string): string {
  return addDays(date, -((new Date(toMs(date)).getUTCDay() + 6) % 7));
}

// The week the demo sentence fills: Monday to the latest Saturday on or before today. The seeded history ends before it.
export function demoWeek(today: string): { monday: string; saturday: string } {
  const saturday = addDays(today, -((new Date(toMs(today)).getUTCDay() + 1) % 7));
  return { monday: addDays(saturday, -5), saturday };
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

const IRREGULAR_ORDINALS: Record<string, string> = {
  one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth",
};

function englishOrdinal(n: number): string {
  return numberWords(n, "en").replace(/\w+$/, (w) => IRREGULAR_ORDINALS[w] ?? (w.endsWith("y") ? `${w.slice(0, -1)}ieth` : `${w}th`));
}

function spokenDay(day: number, lang: Lang): string {
  return lang === "en" ? englishOrdinal(day) : numberWords(day, lang);
}

export function whenPhrase(date: string, today: string, lang: Lang, spoken: boolean): string {
  const ago = daysBetween(date, today);
  if (spoken && lang === "en" && ago === 2) return `${numberWords(2, "en")} days ago`;
  // A language with templates says its own today, yesterday and day before; any other date is its locale's label.
  const words = rb[lang];
  if (words && ago >= 0 && ago <= 2) return [words.today, words.yesterday, words.dayBefore][ago] ?? "";
  // Tamil's relative words are written out, so the read-back doesn't depend on a browser's CLDR copy.
  if (lang === "ta" && ago >= 0 && ago <= 2) return ["இன்று", "நேற்று", "நேற்று முன்தினம்"][ago] ?? "";
  if (ago >= 0 && ago <= 2) return new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: "auto" }).format(-ago, "day");
  const label = dateParts(date, lang)
    .map((p) => (spoken && (lang === "hi" || lang === "en") && p.type === "day" ? spokenDay(Number(p.value), lang) : p.value))
    .join("");
  return lang === "hi" ? `${label} को` : lang === "en" ? `on ${label}` : label;
}

// A range, as "23 से 28 नवंबर तक", "from 23 to 28 November" or "23 முதல் 28 நவம்பர் வரை". The month is said once when
// both dates share it.
export function rangePhrase(from: string, to: string, lang: Lang, spoken: boolean): string {
  const dayMonth = (date: string, month: boolean) =>
    new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", ...(month ? { month: "long" as const } : {}), timeZone: "UTC" })
      .formatToParts(toMs(date))
      .map((p) => (spoken && p.type === "day" ? spokenDay(Number(p.value), lang) : p.value))
      .join("");
  const start = dayMonth(from, from.slice(0, 7) !== to.slice(0, 7));
  const end = dayMonth(to, true);
  const words = rb[lang];
  if (words) return fill(words.range, { from: start, to: end });
  return lang === "hi" ? `${start} से ${end} तक` : lang === "ta" ? `${start} முதல் ${end} வரை` : `from ${start} to ${end}`;
}
