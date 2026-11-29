import { and, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { cards, employers, entries, workers } from "../db/schema.ts";
import { checkAnswer } from "../engine/answer.ts";
import type { Answer, AnswerWhy } from "../engine/answer.ts";
import { daysBetween, todayIST } from "../engine/dates.ts";
import { receiptCode, sha256Hex } from "../engine/hash.ts";
import { carried, inEffect } from "../engine/projections.ts";
import { readBack, textLang } from "../engine/readback.ts";
import type { Verb } from "../engine/readback.ts";
import { asciiDigits, canonical, normalize } from "../engine/text.ts";
import type { BaseBody, Employer, Entry, EntryBody, Lang, RecordView, Source } from "../engine/types.ts";
import { dayKey, isPlainObject, isStorable, NEW_EMPLOYER, validate } from "../engine/validate.ts";
import type { Draft, Problem } from "../engine/validate.ts";
import { packs } from "../packs.ts";
import { cardOf, entryCanonical, FIRST_PREV_HASH, getWorker, listEmployers, readView, uuidShape } from "./read.ts";

// lang is the language text and say are written in: hi, en or ta, whatever the worker's own language is. The voice that
// reads them aloud follows it.
export type Card = { id: string; status: "open" | "saved" | "crossed" | "undone"; text: string; say: string; lang: Lang;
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

// make, confirm, undo, cross, reopen, addEmployer and editEmployer each run in one transaction that first locks the
// worker's row, so two of them for one worker never interleave. prepare takes no lock of its own: it only adds an open
// card, and confirm checks the card again under the lock.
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

// The worker's card made for this client key, in whatever state it is now.
async function cardByKey(db: Db, workerId: string, clientKey: string) {
  const [row] = await db.select().from(cards).where(and(eq(cards.workerId, workerId), eq(cards.clientKey, clientKey)));
  return row;
}

// The body with every string in NFC, so the body column holds the text the canonical string covers.
const nfc = (body: EntryBody): EntryBody =>
  JSON.parse(JSON.stringify(body), (_key, value: unknown) => (typeof value === "string" ? value.normalize("NFC") : value));

const savedOf = ({ seq, hash, lateByDays }: { seq: number; hash: string; lateByDays: number }): Saved =>
  ({ seq, receipt: receiptCode(hash), lateByDays });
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
  const made = draftCard(await readView(db, workerId), input, now, lang);
  return made.ok ? { ok: true, text: made.text, say: made.say, draft: made.draft } : made;
}

// clientKey is the key a phone gave an entry it kept offline: a worker's card with that key is made once.
type Making = { now: Date; source: Source; lang: Lang; conversationId?: string; transcript?: string; clientKey?: string };

// Hand entry's आगे. One locked step makes the new card and crosses the card it replaces. A replaced card that was
// saved meanwhile makes nothing, and a retried आगे gets back the open card its input already made.
export async function make(db: Db, workerId: string, input: unknown, opts: Making & { replaces?: string }):
  Promise<{ ok: true; card: Card } | { ok: false; problems: Problem[] } | { ok: false; reason: "replaced_saved" }> {
  return locked(db, workerId, async (tx) => {
    // The three reads don't depend on one another, so they go out together; the checks that follow keep their order.
    const [old, sent, waiting] = await Promise.all([
      opts.replaces === undefined ? undefined : cardRow(tx, workerId, opts.replaces),
      opts.clientKey === undefined ? undefined : cardByKey(tx, workerId, opts.clientKey),
      tx.select().from(cards).where(and(eq(cards.workerId, workerId), eq(cards.status, "open"))),
    ]);
    if (old?.status === "saved") return { ok: false, reason: "replaced_saved" };
    // A resend of an entry kept on the phone gets its card back, whatever became of it, before any limit is checked.
    if (sent) return { ok: true, card: cardOf(sent) };
    // ponytail: a retry is matched by its input among the open cards; a request id column would tie it to one form.
    const open = waiting.filter((c) => c.id !== old?.id);
    // A worker holds at most 20 waiting cards, so the comparison below stays small and the record can't be filled.
    if (open.length >= 20) return { ok: false, problems: [{ code: "too_many_waiting" }] };
    const twin = open.find((c) => canonical(c.draft.input) === canonical(input));
    const made = twin ? { ok: true as const, card: cardOf(twin) } : await prepare(tx, workerId, input, opts);
    // The replaced card is crossed only once its replacement exists, so a refusal leaves both cards as they were.
    if (made.ok && old?.status === "open") await tx.update(cards).set({ status: "crossed", decidedAt: opts.now }).where(eq(cards.id, old.id));
    return made;
  });
}

export async function prepare(db: Db, workerId: string, input: unknown, opts: Making):
  Promise<{ ok: true; card: Card } | { ok: false; problems: Problem[] }> {
  const made = draftCard(await readView(db, workerId), input, opts.now, opts.lang);
  if (!made.ok) return made;
  const { draft, text, say, verb, numbers, hash } = made;
  // The unique index on (worker, clientKey) settles a race: the loser reads the card the winner made.
  const [row] = await db.insert(cards).values({ workerId, status: "open", draft, text, say, hash, verb, numbers,
    source: opts.source, conversationId: opts.conversationId, transcript: opts.transcript, lang: textLang(opts.lang),
    clientKey: opts.clientKey, createdAt: opts.now }).onConflictDoNothing({ target: [cards.workerId, cards.clientKey] }).returning();
  const stored = row ?? (opts.clientKey === undefined ? undefined : await cardByKey(db, workerId, opts.clientKey));
  if (!stored) throw new Error("prepare: the card insert returned no row");
  return { ok: true, card: cardOf(stored) };
}

export async function confirm(db: Db, workerId: string,
  req: { cardId: string; hash: string; answer?: Answer }, opts: { now: Date }):
  Promise<{ ok: true; saved: Saved[]; undoUntil: string }
    | { ok: false; reason: "not_found" | "stale" | "crossed" | "undone" | "invalid"; problems?: Problem[] }
    | { ok: false; reason: "unclear"; why: AnswerWhy }> {
  return locked(db, workerId, async (tx) => {
    // The record is read with the card: both need only the lock, and only a card still waiting uses the record.
    const [card, view] = await Promise.all([cardRow(tx, workerId, req.cardId), readView(tx, workerId)]);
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
    const [saved] = await Promise.all([
      append(tx, card, view.entries.at(-1), bodies.map((body) => ({ body, lateByDays: late(body) })), card.createdAt, opts.now),
      tx.update(cards).set({ status: "saved", decidedAt: opts.now }).where(eq(cards.id, card.id)),
    ]);
    return { ok: true, saved, undoUntil: undoUntil(opts.now) };
  });
}

// Undo's answers: reversed; already, for a repeat Undo of the same card; day_taken, when a day it would bring back is
// in effect again; too_late, once UNDO_MS has passed; and nothing_to_undo, when later cards changed all of it.
export type UndoReply = { ok: true; outcome: "reversed" | "already"; reversed: number[]; card?: Card }
  | { ok: false; reason: "not_found" | "not_saved" | "too_late" | "nothing_to_undo" }
  | { ok: false; reason: "day_taken"; problems: Problem[] };

export async function undo(db: Db, workerId: string, cardId: string, opts: { now: Date }): Promise<UndoReply> {
  return locked(db, workerId, async (tx) => {
    const card = await cardRow(tx, workerId, cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (card.status === "undone" && card.decidedAt) {
      // A repeat Undo, as after a lost reply, answers as done, with the card the first one made again if it still
      // waits. That card was made at the Undo's own time.
      // ponytail: found by its createdAt; a column naming the undone card would make the link exact.
      const [again] = await tx.select().from(cards).where(and(eq(cards.workerId, workerId), eq(cards.status, "open"),
        eq(cards.createdAt, card.decidedAt)));
      return { ok: true, outcome: "already", reversed: [], ...(again ? { card: cardOf(again) } : {}) };
    }
    if (card.status !== "saved") return { ok: false, reason: "not_saved" };
    if (!card.decidedAt) throw new Error(`undo: saved card ${card.id} has no decidedAt`);
    if (opts.now.getTime() > card.decidedAt.getTime() + UNDO_MS) return { ok: false, reason: "too_late" };
    const view = await readView(tx, workerId);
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
    const toReverse = view.entries.filter((e) => e.cardId === card.id && (e.body.kind === "removal" || live.has(e.seq)));
    const reversed = toReverse.map((e) => e.seq);
    // Later cards fixed or removed all of it, so there is nothing to take back, and the card stays saved.
    if (reversed.length === 0) return { ok: false, reason: "nothing_to_undo" };
    // Undoing a removal brings back the entry it removed, and undoing a fix the details it replaced. Neither may put a
    // day in effect twice, counted as validate counts it, leaving out the entries this Undo reverses.
    const taken = new Map(inEffect(view.entries).flatMap(({ seq, body }) => !reversed.includes(seq)
      && (body.kind === "work" || body.kind === "platform_day")
      ? [[dayKey(body.employerId, body.date, body.kind === "work" ? body.person : undefined), seq] as const] : []));
    for (const e of toReverse) {
      const back = e.body.kind === "removal" || e.body.kind === "fix" ? bySeq.get(e.body.of) : undefined;
      const body = back && carried(back.body);
      if (body?.kind !== "work" && body?.kind !== "platform_day") continue;
      const seq = taken.get(dayKey(body.employerId, body.date, body.kind === "work" ? body.person : undefined));
      if (seq !== undefined) return { ok: false, reason: "day_taken", problems: [{ code: "duplicate", field: "date", seq }] };
    }
    const reversals = await append(tx, card, view.entries.at(-1), toReverse.map(reversal), opts.now, opts.now);
    await tx.update(cards).set({ status: "undone", decidedAt: opts.now }).where(eq(cards.id, card.id));
    // An undone card goes back to waiting: the same input makes a new open card against the record as it now stands,
    // so a wrong undo costs one more tick. Input the record now refuses makes no card. A fix is alone on its card,
    // and the entry it named is no longer in effect, so the card made again names the fix this undo appended.
    const [restoring] = reversals;
    const input = { items: card.draft.input.items.map((item) => (item.kind === "fix" && restoring ? { ...item, of: restoring.seq } : item)) };
    const again = await prepare(tx, workerId, input, { now: opts.now, source: card.source, lang: card.lang,
      conversationId: card.conversationId ?? undefined, transcript: card.transcript ?? undefined });
    return { ok: true, outcome: "reversed", reversed, ...(again.ok ? { card: again.card } : {}) };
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
    const made = draftCard(await readView(tx, workerId), card.draft.input, opts.now, opts.lang);
    if (!made.ok) {
      // Input the record now refuses, such as a day saved since, can never be saved, so the card is crossed and the
      // next waiting card comes up. Cards aren't the record, so nothing is lost.
      await tx.update(cards).set({ status: "crossed", decidedAt: opts.now }).where(eq(cards.id, card.id));
      return made;
    }
    if (made.hash === card.hash) return { ok: true, card: cardOf(card) };
    // Cards aren't the record, so the card is rewritten in place. Its lang goes with its text, so confirm reads it the same way.
    const { draft, text, say, numbers, hash } = made;
    const [row] = await tx.update(cards).set({ draft, text, say, numbers, hash, lang: textLang(opts.lang) }).where(eq(cards.id, card.id)).returning();
    if (!row) throw new Error(`reopen: the update of card ${card.id} returned no row`);
    return { ok: true, card: cardOf(row) };
  });
}

// Employers are profile data, not the record: no card, no entry, and the sheet's save button is the yes.
type Profile = Pick<Employer, "name" | "aliases" | "phone" | "site">;
type Profiled = { ok: true; employer: Employer } | { ok: false; problems: Problem[] };
const PROFILE_FIELDS = ["name", "aliases", "phone", "site"];
// ponytail: 50 employers a worker, refused as bad_input with no field. A problem code of its own when one is needed.
const MAX_EMPLOYERS = 50;
// C0 and C1 controls and the Bidi controls, which make text show one way and read another. ZWNJ and ZWJ, which
// Indian scripts need, are allowed.
const HIDDEN = /[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;

// The sheet's four fields, each trimmed. A phone or site left empty is none, and other names left out are none.
function readProfile(input: unknown): { ok: true; profile: Profile } | { ok: false; problems: Problem[] } {
  if (!isPlainObject(input)) return { ok: false, problems: [{ code: "bad_input" }] };
  const problems: Problem[] = [];
  for (const key of Object.keys(input)) {
    if (!isStorable(key)) problems.push({ code: "bad_input" });
    else if (!PROFILE_FIELDS.includes(key)) problems.push({ code: "bad_input", field: key });
  }
  // Text of 1 to `max` characters that Postgres can store and that hides nothing, or null.
  const text = (value: unknown, max: number) => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim().normalize("NFC");
    return trimmed.length >= 1 && trimmed.length <= max && isStorable(trimmed) && !HIDDEN.test(trimmed) ? trimmed : null;
  };
  const empty = (value: unknown) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");
  const { name, aliases = [], phone, site } = input;
  const named = text(name, 60);
  if (named === null || normalize(named) === "") problems.push({ code: "name_invalid", field: "name" });
  const others = Array.isArray(aliases) && aliases.length <= 10 ? aliases.map((alias) => text(alias, 60)) : [null];
  if (others.some((alias) => alias === null || normalize(alias) === "")) problems.push({ code: "bad_input", field: "aliases" });
  const dial = typeof phone === "string" ? asciiDigits(phone).trim() : null;
  if (!empty(phone) && (dial === null || !/^[\d+ ]{1,20}$/.test(dial) || !/\d/.test(dial))) problems.push({ code: "bad_input", field: "phone" });
  const place = text(site, 80);
  if (!empty(site) && place === null) problems.push({ code: "bad_input", field: "site" });
  if (problems.length > 0 || named === null) return { ok: false, problems };
  return { ok: true, profile: { name: named, aliases: others.filter((alias) => alias !== null),
    phone: empty(phone) ? null : dial, site: empty(site) ? null : place } };
}

// So a new name on a card always finds one employer, no two employers answer to the same name.
function nameTaken(others: Employer[], { name, aliases }: Profile): Problem[] {
  const names = new Set(others.flatMap((e) => [e.name, ...e.aliases]).map(normalize));
  const problems: Problem[] = [];
  if (names.has(normalize(name))) problems.push({ code: "name_taken", field: "name" });
  if (aliases.some((alias) => names.has(normalize(alias)))) problems.push({ code: "name_taken", field: "aliases" });
  return problems;
}

const employerOf = ({ id, name, aliases, phone, site, kind }: typeof employers.$inferSelect): Employer =>
  ({ id, name, aliases, phone, site, kind });

// What addEmployer (or editEmployer, with the id) would refuse, read only: for a request that has no worker of its own yet.
export async function employerProblems(db: Db, workerId: string, input: unknown, editId?: string): Promise<Problem[]> {
  const known = await listEmployers(db, workerId);
  if (editId !== undefined && !known.some((e) => e.id === editId)) return [{ code: "employer_unknown" }];
  const read = readProfile(input);
  if (!read.ok) return read.problems;
  if (editId === undefined && known.length >= MAX_EMPLOYERS) return [{ code: "bad_input" }];
  return nameTaken(known.filter((e) => e.id !== editId), read.profile);
}

// A new employer, of the kind the worker's pack works for.
export async function addEmployer(db: Db, workerId: string, input: unknown): Promise<Profiled> {
  const read = readProfile(input);
  if (!read.ok) return read;
  return locked(db, workerId, async (tx) => {
    const worker = await getWorker(tx, workerId);
    if (!worker) throw new Error(`addEmployer: no worker ${workerId}`);
    const known = await listEmployers(tx, workerId);
    if (known.length >= MAX_EMPLOYERS) return { ok: false, problems: [{ code: "bad_input" }] };
    const problems = nameTaken(known, read.profile);
    if (problems.length > 0) return { ok: false, problems };
    const [row] = await tx.insert(employers).values({ workerId, ...read.profile, kind: packs[worker.pack].employerKind }).returning();
    if (!row) throw new Error("addEmployer: the insert returned no row");
    return { ok: true, employer: employerOf(row) };
  });
}

// The sheet sends all four fields, so one left out is cleared. The employer's kind stays.
export async function editEmployer(db: Db, workerId: string, id: string, input: unknown): Promise<Profiled> {
  return locked(db, workerId, async (tx) => {
    const known = uuidShape.test(id) ? await listEmployers(tx, workerId) : [];
    if (!known.some((e) => e.id === id)) return { ok: false, problems: [{ code: "employer_unknown" }] };
    const read = readProfile(input);
    if (!read.ok) return read;
    const problems = nameTaken(known.filter((e) => e.id !== id), read.profile);
    if (problems.length > 0) return { ok: false, problems };
    const [row] = await tx.update(employers).set(read.profile)
      .where(and(eq(employers.id, id), eq(employers.workerId, workerId))).returning();
    if (!row) throw new Error("editEmployer: the update returned no row");
    return { ok: true, employer: employerOf(row) };
  });
}
