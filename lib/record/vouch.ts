import { randomBytes } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { employers, vouchAnswers, vouchLinks } from "../db/schema.ts";
import { addDays, todayIST } from "../engine/dates.ts";
import { asciiDigits } from "../engine/text.ts";
import type { Lang } from "../engine/types.ts";
import { isStorable } from "../engine/validate.ts";
import { type VouchedDays, vouchShare, workDays } from "../engine/vouch.ts";
import { HIDDEN, LONG_RUN } from "./coworkers.ts";
import { TOKEN_SHAPE } from "./hisaab.ts";
import { readRecord } from "./read.ts";

export const NAME_MAX = 60;
export const MAX_DAYS = 124;

// A person's name as it may be stored: trimmed, 1 to 60 characters, no hidden controls, and no long run of digits (an ID
// number is not a name). Null when it isn't one.
export function personName(raw: unknown): string | null {
  const name = typeof raw === "string" ? raw.trim().normalize("NFC") : "";
  if (name.length < 1 || name.length > NAME_MAX || !isStorable(name) || HIDDEN.test(name) || LONG_RUN.test(asciiDigits(name))) return null;
  return name;
}

// The last four digits of a phone, or null for none given. `false` when what was given isn't four digits.
export function lastFour(raw: unknown): string | null | false {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") return false;
  const digits = asciiDigits(raw.trim());
  if (digits === "") return null;
  return /^\d{4}$/.test(digits) ? digits : false;
}

const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

export type VouchMade = { ok: true; share: string }
  | { ok: false; reason: "no_employer" | "bad_name" | "bad_dates" | "no_days" | "too_many_days" };

// Makes the link for one co-worker and the days the worker worked for one employer between two dates, frozen as the record
// stands now. Only the worker's own entries are read; nothing is written to them. The share text carries the link.
export async function makeVouch(db: Db, workerId: string, employerId: string,
  input: { name: unknown; from: unknown; to: unknown }, { now, lang, origin }: { now: Date; lang: Lang; origin: string }): Promise<VouchMade> {
  const name = personName(input.name);
  if (name === null) return { ok: false, reason: "bad_name" };
  const { from, to } = input;
  if (!isDay(from) || !isDay(to) || from > to || to > todayIST(now)) return { ok: false, reason: "bad_dates" };
  const view = await readRecord(db, workerId);
  const employer = view.employers.find((e) => e.id === employerId);
  if (!employer) return { ok: false, reason: "no_employer" };
  const days = workDays(view, employerId, from, to);
  if (days.length === 0) return { ok: false, reason: "no_days" };
  if (days.length > MAX_DAYS) return { ok: false, reason: "too_many_days" };
  const token = randomBytes(32).toString("base64url");
  await db.insert(vouchLinks).values({
    token, workerId, employerId, name, workerName: view.worker.name, employerName: employer.name, lang, days, createdAt: now,
  });
  return { ok: true, share: vouchShare(lang, { name, worker: view.worker.name, employer: employer.name, days, url: `${origin}/v/${token}` }) };
}

export type Vouch = { verdict: "yes" | "no"; name: string; last4: string | null; at: string };

// What the co-worker's page shows: the days as the worker's link froze them, and the one answer if there is one. Null for a
// token that isn't one or isn't there.
export async function vouchByToken(db: Db, token: string):
  Promise<{ workerName: string; employerName: string; name: string; lang: Lang; days: string[]; answer: Vouch | null } | null> {
  if (!TOKEN_SHAPE.test(token)) return null;
  const [row] = await db.select({
    workerName: vouchLinks.workerName, employerName: vouchLinks.employerName, name: vouchLinks.name, lang: vouchLinks.lang, days: vouchLinks.days,
    verdict: vouchAnswers.verdict, answerName: vouchAnswers.name, last4: vouchAnswers.phoneLast4, answeredAt: vouchAnswers.answeredAt,
  }).from(vouchLinks).leftJoin(vouchAnswers, eq(vouchAnswers.token, vouchLinks.token)).where(eq(vouchLinks.token, token));
  if (!row) return null;
  const { verdict, answerName, last4, answeredAt, ...link } = row;
  return { ...link, answer: verdict && answerName !== null && answeredAt ? { verdict, name: answerName, last4, at: answeredAt.toISOString() } : null };
}

export type Vouched = { ok: true } | { ok: false; reason: "not_found" } | { ok: false; reason: "already"; answer: Vouch };

// Records the co-worker's answer. The first one is kept: the token is the answer's key, so a second insert changes nothing
// and the answer that is there comes back. Only this table is written.
export async function answerVouch(db: Db, token: string, answer: { verdict: "yes" | "no"; name: string; last4: string | null }, now: Date): Promise<Vouched> {
  if (!TOKEN_SHAPE.test(token)) return { ok: false, reason: "not_found" };
  const [link] = await db.select({ token: vouchLinks.token }).from(vouchLinks).where(eq(vouchLinks.token, token));
  if (!link) return { ok: false, reason: "not_found" };
  const put = await db.insert(vouchAnswers).values({ token, verdict: answer.verdict, name: answer.name, phoneLast4: answer.last4, answeredAt: now })
    .onConflictDoNothing().returning({ token: vouchAnswers.token });
  if (put.length > 0) return { ok: true };
  const found = await vouchByToken(db, token);
  return found?.answer ? { ok: false, reason: "already", answer: found.answer } : { ok: false, reason: "not_found" };
}

export type VouchRow = { employerId: string; employerName: string; asked: string; count: number; answer: Vouch | null };

// Every link the worker made with how it was answered, newest first, for the employer and board screens.
export async function vouchRows(db: Db, workerId: string): Promise<VouchRow[]> {
  const rows = await db.select({
    employerId: vouchLinks.employerId, employerName: employers.name, asked: vouchLinks.name, days: vouchLinks.days,
    verdict: vouchAnswers.verdict, answerName: vouchAnswers.name, last4: vouchAnswers.phoneLast4, answeredAt: vouchAnswers.answeredAt,
  }).from(vouchLinks)
    .innerJoin(employers, eq(employers.id, vouchLinks.employerId))
    .leftJoin(vouchAnswers, eq(vouchAnswers.token, vouchLinks.token))
    .where(eq(vouchLinks.workerId, workerId))
    .orderBy(desc(vouchLinks.createdAt), desc(vouchLinks.token));
  return rows.map((r) => ({
    employerId: r.employerId, employerName: r.employerName, asked: r.asked, count: r.days.length,
    answer: r.verdict && r.answerName !== null && r.answeredAt ? { verdict: r.verdict, name: r.answerName, last4: r.last4, at: r.answeredAt.toISOString() } : null,
  }));
}

// Each employer's yes answers, for the printed declaration. A no isn't printed.
export async function vouchesByEmployer(db: Db, workerId: string): Promise<Record<string, VouchedDays[]>> {
  const by: Record<string, VouchedDays[]> = {};
  for (const r of (await vouchRows(db, workerId)).toReversed()) {
    if (r.answer?.verdict !== "yes") continue;
    (by[r.employerId] ??= []).push({ name: r.answer.name, count: r.count, at: todayIST(new Date(r.answer.at)), last4: r.answer.last4 });
  }
  return by;
}
