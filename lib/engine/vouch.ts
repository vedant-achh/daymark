import { t } from "../i18n.ts";
import { daysBetween } from "./dates.ts";
import { LOCALE } from "./languages.ts";
import { inEffect } from "./projections.ts";
import type { Lang, RecordView } from "./types.ts";

// What a co-worker's yes comes to on the worker's screens and in the printed declaration. `at` is the IST date it was given.
export type VouchedDays = { name: string; count: number; at: string; last4: string | null };

// A day of the month and the month: "28 नवंबर".
export const dayMonth = (date: string, lang: Lang): string =>
  new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", timeZone: "UTC" })
    .format(Date.parse(`${date}T00:00:00Z`)).replaceAll("॰", ""); // the abbreviation sign is missing from the Anek subset

// The days of the worker's own work for one employer that a vouch can be about, oldest first, once each. A co-worker's day
// written down by the worker (a "person" entry) is not the worker's own, and a changed or removed entry is gone.
export function workDays(view: RecordView, employerId: string, from = "0000-01-01", to = "9999-12-31"): string[] {
  const days = inEffect(view.entries).flatMap(({ body }) =>
    body.employerId === employerId && body.kind === "work" && body.person === undefined && body.date >= from && body.date <= to ? [body.date] : []);
  return [...new Set(days)].toSorted();
}

// "12 नवंबर से 14 नवंबर, 17 नवंबर": a run of days in a row reads as one range.
export function daysText(days: string[], lang: Lang): string {
  const runs: string[][] = [];
  for (const day of days) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (run && last !== undefined && daysBetween(last, day) === 1) run.push(day);
    else runs.push([day]);
  }
  return runs.map((run) => {
    const [first, last] = [run[0] ?? "", run.at(-1) ?? ""];
    return first === last ? dayMonth(first, lang) : t(lang, "dateRange", { from: dayMonth(first, lang), to: dayMonth(last, lang) });
  }).join(", ");
}

const SHARE_DAYS_LIMIT = 600;

// The WhatsApp text for the co-worker. The days are cut to a limit before the link goes in, so a long list can't cut it off.
export function vouchShare(lang: Lang, v: { name: string; worker: string; employer: string; days: string[]; url: string }): string {
  const text = daysText(v.days, lang);
  const days = text.length > SHARE_DAYS_LIMIT ? `${text.slice(0, SHARE_DAYS_LIMIT)}…` : text;
  return t(lang, "vouchShare", { name: v.name, worker: v.worker, employer: v.employer, days, url: v.url });
}

// "रमेश (फ़ोन …1234): 12 दिन की गवाही, 28 नवंबर 2026" for the printed declaration, in the page's language.
export function vouchPrintLine(lang: Lang, v: VouchedDays, date: string): string {
  const who = v.last4 === null ? v.name : t(lang, "vouchWho4", { name: v.name, last4: v.last4 });
  return t(lang, "vouchPrint", { who, count: v.count, date });
}
