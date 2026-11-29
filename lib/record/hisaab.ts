import { randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { documents, hisaabAnswers, hisaabLinks, workers } from "../db/schema.ts";
import { demoWeek, todayIST } from "../engine/dates.ts";
import type { DocModel } from "../engine/document.ts";
import { weeklyHisaab, withReplyLink } from "../engine/hisaab.ts";
import type { Lang } from "../engine/types.ts";
import { saveDocument } from "./documents.ts";
import { readRecord } from "./read.ts";

export type HisaabMade =
  | { ok: true; id: string; share: string }
  | { ok: false; reason: "no_days" | "no_employer" | "too_many_documents" };

// 32 random bytes as base64url: 43 characters, the shape the table's check wants. The link is the employer's only permission.
export const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;
export const NOTE_MAX = 280;

// Makes one employer's weekly hisaab, frozen as the record stands now, and saves it with the link the employer answers on.
// The week is the last full one unless a caller names another. The share text comes back with the id and the link in it,
// so the button needs no second request. With no origin there is no link, and the hisaab is the text alone.
export async function makeHisaab(db: Db, workerId: string, employerId: string,
  { now, lang, week = demoWeek(todayIST(now)), origin }: { now: Date; lang: Lang; week?: { monday: string; saturday: string }; origin?: string }): Promise<HisaabMade> {
  const view = await readRecord(db, workerId);
  if (!view.employers.some((e) => e.id === employerId)) return { ok: false, reason: "no_employer" };
  const made = weeklyHisaab(view, employerId, week, lang);
  if (!made) return { ok: false, reason: "no_days" };
  const token = randomBytes(32).toString("base64url");
  const draft = origin === undefined ? made : withReplyLink(made, `${origin}/h/${token}`);
  // The document and its link go in together, so a hisaab with no link to answer on can't be left behind.
  return db.transaction(async (tx) => {
    // A second tap, or a retry, on a record that hasn't changed gets the hisaab the first one made, with its link, not a
    // twin. The worker's row is locked first so two taps at once see each other.
    await tx.select({ id: workers.id }).from(workers).where(eq(workers.id, workerId)).for("update");
    const held = await tx.select({ id: documents.id, share: sql<string>`${documents.model}->>'share'`, lang: documents.lang,
      from: documents.coversFrom, to: documents.coversTo, receipt: documents.lastReceipt })
      .from(documents).innerJoin(hisaabLinks, eq(hisaabLinks.documentId, documents.id))
      .where(and(eq(documents.workerId, workerId), eq(hisaabLinks.employerId, employerId)));
    const same = held.find((d) => d.lang === draft.lang && d.from === draft.coversFrom && d.to === draft.coversTo && d.receipt === draft.lastReceipt);
    if (same) return { ok: true, id: same.id, share: same.share } as const;
    const saved = await saveDocument(tx, workerId, draft, { now });
    if (!saved.ok) return saved;
    await tx.insert(hisaabLinks).values({ token, documentId: saved.id, workerId, employerId, createdAt: now });
    return { ok: true, id: saved.id, share: draft.model.share } as const;
  });
}

export type Reply = { verdict: "ok" | "wrong"; note: string | null; answeredAt: string };

// What the employer's page shows: the hisaab as it was made, and the one answer if there is one. Null for a token that
// isn't one or isn't there. Nothing about the worker beyond the document's own text is read.
export async function hisaabByToken(db: Db, token: string):
  Promise<{ title: string; lang: Lang; model: DocModel; lastReceipt: string | null; reply: Reply | null } | null> {
  if (!TOKEN_SHAPE.test(token)) return null;
  const [row] = await db.select({
    title: documents.title, lang: documents.lang, model: documents.model, lastReceipt: documents.lastReceipt,
    verdict: hisaabAnswers.verdict, note: hisaabAnswers.note, answeredAt: hisaabAnswers.answeredAt,
  }).from(hisaabLinks)
    .innerJoin(documents, eq(documents.id, hisaabLinks.documentId))
    .leftJoin(hisaabAnswers, eq(hisaabAnswers.documentId, hisaabLinks.documentId))
    .where(eq(hisaabLinks.token, token));
  if (!row) return null;
  const { verdict, note, answeredAt, ...doc } = row;
  return { ...doc, reply: verdict && answeredAt ? { verdict, note, answeredAt: answeredAt.toISOString() } : null };
}

export type Answered = { ok: true } | { ok: false; reason: "not_found" } | { ok: false; reason: "already"; reply: Reply };

// Records the employer's answer. The first one is kept: the document id is the answer's key, so a second insert changes
// nothing and the answer that is there comes back. Only this table is written; the worker's entries are not reachable here.
export async function answerHisaab(db: Db, token: string, answer: { verdict: "ok" | "wrong"; note: string | null }, now: Date): Promise<Answered> {
  if (!TOKEN_SHAPE.test(token)) return { ok: false, reason: "not_found" };
  const [link] = await db.select({ documentId: hisaabLinks.documentId }).from(hisaabLinks).where(eq(hisaabLinks.token, token));
  if (!link) return { ok: false, reason: "not_found" };
  const put = await db.insert(hisaabAnswers).values({ documentId: link.documentId, ...answer, answeredAt: now })
    .onConflictDoNothing().returning({ documentId: hisaabAnswers.documentId });
  if (put.length > 0) return { ok: true };
  const found = await hisaabByToken(db, token);
  return found?.reply ? { ok: false, reason: "already", reply: found.reply } : { ok: false, reason: "not_found" };
}

export type HisaabStatus = { status: "waiting" } | { status: "ok" | "wrong"; note: string | null; at: string };

// Each employer's newest hisaab and how it was answered, for the worker's Home and employer screens.
export async function hisaabStatuses(db: Db, workerId: string): Promise<Map<string, HisaabStatus>> {
  const rows = await db.select({
    employerId: hisaabLinks.employerId, verdict: hisaabAnswers.verdict, note: hisaabAnswers.note, answeredAt: hisaabAnswers.answeredAt,
  }).from(hisaabLinks)
    .leftJoin(hisaabAnswers, eq(hisaabAnswers.documentId, hisaabLinks.documentId))
    .where(eq(hisaabLinks.workerId, workerId))
    .orderBy(desc(hisaabLinks.createdAt), desc(hisaabLinks.token));
  const out = new Map<string, HisaabStatus>();
  for (const row of rows) {
    if (out.has(row.employerId)) continue;
    out.set(row.employerId, row.verdict && row.answeredAt
      ? { status: row.verdict, note: row.note, at: row.answeredAt.toISOString() } : { status: "waiting" });
  }
  return out;
}
