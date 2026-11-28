import { and, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { cards, employers, entries, workers } from "../db/schema.ts";
import { checkAnswer } from "../engine/answer.ts";
import type { Answer, AnswerWhy } from "../engine/answer.ts";
import { daysBetween, todayIST } from "../engine/dates.ts";
import { sha256Hex } from "../engine/hash.ts";
import { carried, inEffect } from "../engine/projections.ts";
import { readBack } from "../engine/readback.ts";
import type { Verb } from "../engine/readback.ts";
import { canonical } from "../engine/text.ts";
import type { BaseBody, Entry, EntryBody, Lang, RecordView, Source } from "../engine/types.ts";
import { NEW_EMPLOYER, validate } from "../engine/validate.ts";
import type { Draft, Problem } from "../engine/validate.ts";
import { cardOf, entryCanonical, FIRST_PREV_HASH, readRecord, uuidShape } from "./read.ts";

export type Card = { id: string; status: "open" | "saved" | "crossed" | "undone"; text: string; say: string;
  hash: string; verb: Verb; numbers: number[]; draft: Draft; source: Source; createdAt: string; decidedAt: string | null };
export type Saved = { seq: number; receipt: string; lateByDays: number };
export const UNDO_MS = 15_000; // the toast offers Undo for 8 s; the rest is network slack

// validate, then readBack: the card an input makes against the record as it stands, with the hash that binds it.
function draftCard(view: RecordView, input: unknown, now: Date, lang: Lang) {
  const checked = validate(input, view, now);
  if (!checked.ok) return checked;
  const { draft } = checked;
  const { text, say, verb, numbers } = readBack(draft, view, now, lang);
  return { ok: true as const, draft, text, say, verb, numbers, hash: sha256Hex(canonical({ draft, text, say })) };
}

// confirm, undo, cross and reopen each run in one transaction that first locks the worker's row, so two of them for
// one worker never interleave. prepare takes no lock of its own: it only adds an open card, and confirm checks the
// card again under the lock.
function locked<T>(db: Db, workerId: string, change: (tx: Db) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.select({ id: workers.id }).from(workers).where(eq(workers.id, workerId)).for("update");
    return change(tx);
  });
}

// The worker's card with this id. An id that isn't a uuid names no card.
async function cardRow(db: Db, workerId: string, cardId: string) {
  if (!uuidShape.test(cardId)) return undefined;
  const [row] = await db.select().from(cards).where(and(eq(cards.id, cardId), eq(cards.workerId, workerId)));
  return row;
}

// The body with every string in NFC, so the body column holds the text the canonical string covers.
const nfc = (body: EntryBody): EntryBody =>
  JSON.parse(JSON.stringify(body), (_key, value: unknown) => (typeof value === "string" ? value.normalize("NFC") : value));

// An entry's receipt code is the first 8 characters of its hash.
const savedOf = ({ seq, hash, lateByDays }: { seq: number; hash: string; lateByDays: number }): Saved =>
  ({ seq, receipt: hash.slice(0, 8), lateByDays });
const undoUntil = (decidedAt: Date) => new Date(decidedAt.getTime() + UNDO_MS).toISOString();

type Appended = { body: EntryBody; lateByDays: number };

// Appends the card's entries after `last`, each one's prevHash the hash of the entry before it, and returns their
// receipts. The worker id comes from the card's row, as Postgres stores it, so the hash can't depend on how a caller
// spelled the id.
async function append(tx: Db, card: typeof cards.$inferSelect, last: Entry | undefined, items: Appended[],
  receivedAt: Date, confirmedAt: Date): Promise<Saved[]> {
  let seq = last?.seq ?? 0;
  let prevHash = last?.hash ?? FIRST_PREV_HASH;
  const rows: Array<typeof entries.$inferInsert> = [];
  for (const item of items) {
    seq += 1;
    const body = nfc(item.body);
    const entry = { seq, body, cardId: card.id, source: card.source, conversationId: card.conversationId,
      transcript: card.transcript, receivedAt: receivedAt.toISOString(), confirmedAt: confirmedAt.toISOString(),
      lateByDays: item.lateByDays, prevHash };
    const text = entryCanonical(card.workerId, entry);
    const hash = sha256Hex(text);
    rows.push({ ...entry, workerId: card.workerId, kind: body.kind, workDate: carried(body)?.date ?? null, receivedAt,
      confirmedAt, hash, canonical: text });
    prevHash = hash;
  }
  if (rows.length > 0) await tx.insert(entries).values(rows); // an undo may have nothing left to reverse
  return rows.map(savedOf);
}

// The draft comes too, so hand entry can show the rate the card would remember.
export async function preview(db: Db, workerId: string, input: unknown, now: Date, lang: Lang):
  Promise<{ ok: true; text: string; say: string; draft: Draft } | { ok: false; problems: Problem[] }> {
  const made = draftCard(await readRecord(db, workerId), input, now, lang);
  return made.ok ? { ok: true, text: made.text, say: made.say, draft: made.draft } : made;
}

export async function prepare(db: Db, workerId: string, input: unknown,
  opts: { now: Date; source: Source; lang: Lang; conversationId?: string; transcript?: string }):
  Promise<{ ok: true; card: Card } | { ok: false; problems: Problem[] }> {
  const made = draftCard(await readRecord(db, workerId), input, opts.now, opts.lang);
  if (!made.ok) return made;
  const { draft, text, say, verb, numbers, hash } = made;
  const [row] = await db.insert(cards).values({ workerId, status: "open", draft, text, say, hash, verb, numbers,
    source: opts.source, conversationId: opts.conversationId, transcript: opts.transcript, lang: opts.lang,
    createdAt: opts.now }).returning();
  if (!row) throw new Error("prepare: the card insert returned no row");
  return { ok: true, card: cardOf(row) };
}

export async function confirm(db: Db, workerId: string,
  req: { cardId: string; hash: string; answer?: Answer }, opts: { now: Date }):
  Promise<{ ok: true; saved: Saved[]; undoUntil: string }
    | { ok: false; reason: "not_found" | "stale" | "crossed" | "undone" | "invalid"; problems?: Problem[] }
    | { ok: false; reason: "unclear"; why: AnswerWhy }> {
  return locked(db, workerId, async (tx) => {
    const card = await cardRow(tx, workerId, req.cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (card.status === "saved") {
      if (!card.decidedAt) throw new Error(`confirm: saved card ${card.id} has no decidedAt`);
      const own = await tx.select().from(entries).where(and(eq(entries.workerId, workerId), eq(entries.cardId, card.id)))
        .orderBy(entries.seq);
      return { ok: true, saved: own.map(savedOf), undoUntil: undoUntil(card.decidedAt) };
    }
    if (card.status === "crossed" || card.status === "undone") return { ok: false, reason: card.status };
    if (card.hash !== req.hash) return { ok: false, reason: "stale" };
    if (req.answer) {
      // The server can't tell when the card was read out, so every word sent with the answer counts.
      const checked = checkAnswer({ id: card.id, say: card.say, numbers: card.numbers, openedAt: 0 }, req.answer.call, req.answer.heard);
      if (!checked.save) return { ok: false, reason: "unclear", why: checked.why };
    }
    const view = await readRecord(tx, workerId);
    // The record may have changed since the card was made, so the card is read again inside the lock.
    const again = draftCard(view, card.draft.input, opts.now, card.lang);
    if (!again.ok) return { ok: false, reason: "invalid", problems: again.problems };
    // The worker saves exactly what they saw: other bodies, or other words, need a new card.
    if (canonical(again.draft.bodies) !== canonical(card.draft.bodies) || again.text !== card.text) return { ok: false, reason: "stale" };
    let { bodies } = again.draft;
    if (again.draft.newEmployer) {
      const [made] = await tx.insert(employers).values({ workerId, ...again.draft.newEmployer, createdAt: opts.now })
        .returning({ id: employers.id });
      if (!made) throw new Error("confirm: the employer insert returned no row");
      const named = (b: BaseBody): BaseBody => (b.employerId === NEW_EMPLOYER ? { ...b, employerId: made.id } : b);
      bodies = bodies.map((b) => (b.kind === "removal" ? b : b.kind === "fix" ? { ...b, body: named(b.body) } : named(b)));
    }
    const today = todayIST(opts.now);
    // Days late, counted from the date the body is about: a fix's replacement's, and none for a removal.
    const late = (body: EntryBody) => {
      const date = carried(body)?.date;
      return date === undefined ? 0 : Math.max(0, daysBetween(date, today));
    };
    const saved = await append(tx, card, view.entries.at(-1), bodies.map((body) => ({ body, lateByDays: late(body) })),
      card.createdAt, opts.now);
    await tx.update(cards).set({ status: "saved", decidedAt: opts.now }).where(eq(cards.id, card.id));
    return { ok: true, saved, undoUntil: undoUntil(opts.now) };
  });
}

export async function undo(db: Db, workerId: string, cardId: string, opts: { now: Date }):
  Promise<{ ok: true; reversed: number[]; card?: Card } | { ok: false; reason: "not_found" | "not_saved" | "too_late" }> {
  return locked(db, workerId, async (tx) => {
    const card = await cardRow(tx, workerId, cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (card.status !== "saved") return { ok: false, reason: "not_saved" };
    if (!card.decidedAt) throw new Error(`undo: saved card ${card.id} has no decidedAt`);
    if (opts.now.getTime() > card.decidedAt.getTime() + UNDO_MS) return { ok: false, reason: "too_late" };
    const view = await readRecord(tx, workerId);
    const live = new Set(inEffect(view.entries).map((x) => x.seq));
    const bySeq = new Map(view.entries.map((e) => [e.seq, e]));
    // A base entry is removed, and so is a removal, which brings back what it removed. A fix gives way to the details
    // it replaced, with their late label, so undoing a fix to an old day doesn't mark the day late.
    const reversal = (e: Entry): Appended => {
      if (e.body.kind !== "fix") return { body: { kind: "removal", of: e.seq, reason: "undone" }, lateByDays: 0 };
      const replaced = bySeq.get(e.body.of);
      const body = replaced && carried(replaced.body);
      if (!replaced || !body) throw new Error(`undo: fix ${e.seq} replaced no entry that carried a body`);
      return { body: { kind: "fix", of: e.seq, body }, lateByDays: replaced.lateByDays };
    };
    // A base entry or fix that a later card has fixed or removed is left as it is.
    // ponytail: undo doesn't run validate, so if a second entry for a removed day is saved inside those 15 seconds,
    // undoing the removal leaves two. Add a duplicate check here if that ever happens.
    const toReverse = view.entries.filter((e) => e.cardId === card.id && (e.body.kind === "removal" || live.has(e.seq)));
    const reversals = await append(tx, card, view.entries.at(-1), toReverse.map(reversal), opts.now, opts.now);
    await tx.update(cards).set({ status: "undone", decidedAt: opts.now }).where(eq(cards.id, card.id));
    const reversed = toReverse.map((e) => e.seq);
    // An undone card goes back to waiting: the same input makes a new open card against the record as it now stands,
    // so a wrong undo costs one more tick. Input the record now refuses makes no card. A fix is alone on its card,
    // and the entry it named is no longer in effect, so the card made again names the fix this undo appended.
    const [restoring] = reversals;
    const input = { items: card.draft.input.items.map((item) => (item.kind === "fix" && restoring ? { ...item, of: restoring.seq } : item)) };
    const again = await prepare(tx, workerId, input, { now: opts.now, source: card.source, lang: card.lang,
      conversationId: card.conversationId ?? undefined, transcript: card.transcript ?? undefined });
    return again.ok ? { ok: true, reversed, card: again.card } : { ok: true, reversed };
  });
}

export async function cross(db: Db, workerId: string, cardId: string, opts: { now: Date }):
  Promise<{ ok: true } | { ok: false; reason: "not_found" | "not_open" }> {
  return locked(db, workerId, async (tx) => {
    const card = await cardRow(tx, workerId, cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (card.status !== "open") return { ok: false, reason: "not_open" };
    await tx.update(cards).set({ status: "crossed", decidedAt: opts.now }).where(eq(cards.id, card.id));
    return { ok: true };
  });
}

export async function reopen(db: Db, workerId: string, cardId: string, opts: { now: Date; lang: Lang }):
  Promise<{ ok: true; card: Card } | { ok: false; reason: "not_found" | "not_open" } | { ok: false; problems: Problem[] }> {
  return locked(db, workerId, async (tx) => {
    const card = await cardRow(tx, workerId, cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (card.status !== "open") return { ok: false, reason: "not_open" };
    const made = draftCard(await readRecord(tx, workerId), card.draft.input, opts.now, opts.lang);
    if (!made.ok) return made;
    if (made.hash === card.hash) return { ok: true, card: cardOf(card) };
    // Cards aren't the record, so the card is rewritten in place. Its lang goes with its text, so confirm reads it the same way.
    const { draft, text, say, numbers, hash } = made;
    const [row] = await tx.update(cards).set({ draft, text, say, numbers, hash, lang: opts.lang }).where(eq(cards.id, card.id)).returning();
    if (!row) throw new Error(`reopen: the update of card ${card.id} returned no row`);
    return { ok: true, card: cardOf(row) };
  });
}
