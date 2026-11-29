import { randomUUID } from "node:crypto";
import test from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { cards, entries } from "../db/schema.ts";
import { freshDb } from "../db/testing.ts";
import type { Answer } from "../engine/answer.ts";
import { balances, boardDays, filterLog } from "../engine/projections.ts";
import type { Entry, RecordView } from "../engine/types.ts";
import type { ItemInput } from "../engine/validate.ts";
import { confirm, cross, make, prepare, preview, reopen, undo } from "./record.ts";
import { readRecord, verifyChain } from "./read.ts";
import { seedWorker } from "./seed.ts";

const now = new Date("2026-11-28T13:00:00Z"); // Saturday 28 Nov, 18:30 IST, as in the engine's fixture
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);
const hand = { source: "hand", lang: "hi" } as const;

// prepare, then confirm with the card's own hash, both asserted to succeed.
async function save(db: Db, workerId: string, item: ItemInput, at = now) {
  const made = await prepare(db, workerId, { items: [item] }, { now: at, ...hand });
  assert.ok(made.ok, JSON.stringify(made));
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now: at });
  assert.ok(done.ok, JSON.stringify(done));
  return { card: made.card, saved: done.saved };
}

// A worker whose one employer, शर्मा जी, came in on a card that saved a day there: 2 Nov at ₹700, on its date.
async function start(t: TestContext) {
  const { db, close } = await freshDb();
  t.after(close);
  const workerId = await seedWorker(db, "empty", now);
  await save(db, workerId, { kind: "work", employer: { newName: "शर्मा जी" }, date: "2026-11-02", rate: 700 }, ist("2026-11-02", "19:00"));
  const [e1] = (await readRecord(db, workerId)).employers;
  assert.ok(e1);
  return { db, workerId, e1: e1.id };
}

test("prepare then confirm: readRecord shows the card's entries, and boardDays rises by the days saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const before = await readRecord(db, workerId);
  const made = await prepare(db, workerId,
    { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-25", to: "2026-11-27", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  assert.deepEqual((await readRecord(db, workerId)).entries, before.entries);
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now });
  assert.ok(done.ok);
  const after = await readRecord(db, workerId);
  const day = (date: string) => ({ kind: "work", employerId: e1, date, part: "full", ratePaise: 70000 });
  const own = after.entries.filter((e) => e.cardId === made.card.id);
  assert.deepEqual(own.map((e) => e.body), [day("2026-11-25"), day("2026-11-26"), day("2026-11-27")]);
  assert.deepEqual(done.saved.map((s) => s.receipt), own.map((e) => e.hash.slice(0, 8)));
  assert.equal(boardDays(before, "2026-11-28").count, 1);
  assert.equal(boardDays(after, "2026-11-28").count, 4);
});

test("confirming twice saves once, and both calls return the same receipts", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  const req = { cardId: made.card.id, hash: made.card.hash };
  const first = await confirm(db, workerId, req, { now });
  const second = await confirm(db, workerId, req, { now: new Date(now.getTime() + 2_000) });
  assert.ok(first.ok);
  assert.deepEqual(second, first);
  assert.equal((await readRecord(db, workerId)).entries.length, 2);
});

test("a wrong hash → stale, and nothing is saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: "0".repeat(64) }, { now }), { ok: false, reason: "stale" });
  const view = await readRecord(db, workerId);
  assert.equal(view.entries.length, 1);
  assert.deepEqual(view.openCards.map((c) => c.id), [made.card.id]);
});

// The agent's report of the worker's yes to a card: its quote and numbers, and what the worker said once the card opened.
const yesTo = (cardId: string, quote: string, said: string, numbers: number[] = []): Answer =>
  ({ call: { cardId, verdict: "yes", quote, numbers }, heard: [{ text: said, at: now.getTime() }] });

test("confirm with an answer whose quote wasn't heard → unclear, and nothing is saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  const answer = yesTo(made.card.id, "हाँ जी", "ठीक है");
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash, answer }, { now }),
    { ok: false, reason: "unclear", why: "quote_not_heard" });
  const view = await readRecord(db, workerId);
  assert.equal(view.entries.length, 1);
  assert.deepEqual(view.openCards.map((c) => c.id), [made.card.id]);
});

test("confirm with a good answer → saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  const answer = yesTo(made.card.id, "हाँ जी", "हाँ जी, ७०० लिख दो", [700]);
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash, answer }, { now });
  assert.ok(done.ok, JSON.stringify(done));
  assert.equal(done.saved.length, 1);
  const view = await readRecord(db, workerId);
  assert.equal(view.entries.length, 2);
  assert.deepEqual(view.openCards, []);
});

test("confirm with an answer that only repeats the card's read-back → unclear, an echo", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  // The read-back writes "लिख दूँ" with a candrabindu, and the worker's words come back with an anusvara.
  const answer = yesTo(made.card.id, "लिख दूँ", "लिख दू\u0902");
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash, answer }, { now }),
    { ok: false, reason: "unclear", why: "echo" });
});

test("a wrong hash with an answer that fails the check → stale, as without one", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  const answer = yesTo(made.card.id, "हाँ जी", "ठीक है");
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: "0".repeat(64), answer }, { now }), { ok: false, reason: "stale" });
});

test("two cards for one day: both prepared, the first confirmed, the second → invalid with a duplicate problem", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const input = { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] };
  const a = await prepare(db, workerId, input, { now, ...hand });
  const b = await prepare(db, workerId, input, { now, ...hand });
  assert.ok(a.ok && b.ok);
  const first = await confirm(db, workerId, { cardId: a.card.id, hash: a.card.hash }, { now });
  assert.ok(first.ok);
  assert.deepEqual(await confirm(db, workerId, { cardId: b.card.id, hash: b.card.hash }, { now }),
    { ok: false, reason: "invalid", problems: [{ code: "duplicate", item: 0, field: "date", seq: 2 }] });
  assert.equal((await readRecord(db, workerId)).entries.length, 2);
});

test("the remembered rate changes before confirm → stale (card A for 28 Nov with no rate reads ₹700; then a card for 27 Nov at ₹750 is saved; confirming A → stale)", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const a = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28" }] }, { now, ...hand });
  assert.ok(a.ok);
  assert.match(a.card.text, /₹700/);
  await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 750 });
  assert.deepEqual(await confirm(db, workerId, { cardId: a.card.id, hash: a.card.hash }, { now }), { ok: false, reason: "stale" });
  assert.equal((await readRecord(db, workerId)).entries.length, 2);
});

test("cross, then confirm → crossed", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  assert.deepEqual(await cross(db, workerId, made.card.id, { now }), { ok: true });
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now }), { ok: false, reason: "crossed" });
  const view = await readRecord(db, workerId);
  assert.equal(view.entries.length, 1);
  assert.deepEqual(view.openCards, []);
});

test("undo 14 s after the save removes the entries and boardDays drops back; undo at 16 s → too_late; undo again → already, with the card the first undo made again", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const days = async () => boardDays(await readRecord(db, workerId), "2026-11-28").count;
  const later = (seconds: number) => new Date(now.getTime() + seconds * 1000);
  const range = await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-26", to: "2026-11-27", rate: 700 });
  assert.equal(await days(), 3);
  const undone = await undo(db, workerId, range.card.id, { now: later(14) });
  assert.ok(undone.ok && undone.outcome === "reversed", JSON.stringify(undone));
  assert.deepEqual(undone.reversed, [2, 3]);
  assert.equal(await days(), 1);
  const day = await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 });
  assert.deepEqual(await undo(db, workerId, day.card.id, { now: later(16) }), { ok: false, reason: "too_late" });
  assert.equal(await days(), 2);
  // A repeat Undo, as after a lost reply, answers as done, with the card the first one made again.
  const repeat = await undo(db, workerId, range.card.id, { now: later(15) });
  assert.ok(repeat.ok && repeat.outcome === "already", JSON.stringify(repeat));
  assert.equal(repeat.card?.id, undone.card?.id);
  assert.equal(await days(), 2);
});

// The answer when an Undo would bring back a day that is in effect again: nothing is appended, and the card stays saved.
const dayTaken = (seq: number) => ({ ok: false, reason: "day_taken", problems: [{ code: "duplicate", field: "date", seq }] });
const statusOf = async (db: Db, cardId: string) =>
  (await db.select({ status: cards.status }).from(cards).where(eq(cards.id, cardId)))[0]?.status;

test("undo of a removal after the day was saved again → day_taken: nothing is appended, the card stays saved, and owed counts the day once", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const owed = async () => balances(await readRecord(db, workerId)).byEmployer.find((b) => b.employerId === e1)?.owedPaise;
  const [day] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(day);
  const removal = await save(db, workerId, { kind: "removal", of: day.seq, reason: "गलत दिन" });
  const [again] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(again);
  const before = (await readRecord(db, workerId)).entries.length;
  assert.deepEqual(await undo(db, workerId, removal.card.id, { now: new Date(now.getTime() + 7_000) }), dayTaken(again.seq));
  assert.equal((await readRecord(db, workerId)).entries.length, before);
  assert.equal(await statusOf(db, removal.card.id), "saved");
  assert.equal(await owed(), 70000 + 70000);
});

test("make crosses the card it replaces in the same step, a retried make returns the same open card, and a replaced card saved meanwhile makes nothing", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const at = (rate: number) => ({ items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-27", rate }] });
  const first = await make(db, workerId, at(700), { now, ...hand });
  assert.ok(first.ok);
  const second = await make(db, workerId, at(750), { now, ...hand, replaces: first.card.id });
  assert.ok(second.ok);
  assert.equal(await statusOf(db, first.card.id), "crossed");
  const retried = await make(db, workerId, at(750), { now, ...hand, replaces: first.card.id });
  assert.ok(retried.ok && retried.card.id === second.card.id, JSON.stringify(retried));
  assert.deepEqual((await readRecord(db, workerId)).openCards.map((c) => c.id), [second.card.id]);
  assert.ok((await confirm(db, workerId, { cardId: second.card.id, hash: second.card.hash }, { now })).ok);
  assert.deepEqual(await make(db, workerId, at(800), { now, ...hand, replaces: second.card.id }), { ok: false, reason: "replaced_saved" });
  assert.deepEqual((await readRecord(db, workerId)).openCards, []);
});

test("make refuses a 21st waiting card → too_many_waiting, before it compares the open cards", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const at = (rate: number) => ({ items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-27", rate }] });
  for (let rate = 700; rate < 720; rate += 1) assert.ok((await make(db, workerId, at(rate), { now, ...hand })).ok);
  const refused = { ok: false, problems: [{ code: "too_many_waiting" }] };
  assert.deepEqual(await make(db, workerId, at(720), { now, ...hand }), refused);
  // Even the input of a card already waiting is refused, so a worker at the cap costs no comparison.
  assert.deepEqual(await make(db, workerId, at(700), { now, ...hand }), refused);
});

test("make replacing a card with 21 waiting → too_many_waiting, and the card it would replace still waits", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const at = (rate: number) => ({ items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-27", rate }] });
  const first = await make(db, workerId, at(700), { now, ...hand });
  if (!first.ok) assert.fail("the first card wasn't made");
  for (let rate = 701; rate < 720; rate += 1) assert.ok((await make(db, workerId, at(rate), { now, ...hand })).ok);
  // A 21st, as an Undo brings back past the cap.
  assert.ok((await prepare(db, workerId, at(720), { now, ...hand })).ok);
  assert.deepEqual(await make(db, workerId, at(800), { now, ...hand, replaces: first.card.id }),
    { ok: false, problems: [{ code: "too_many_waiting" }] });
  assert.equal(await statusOf(db, first.card.id), "open");
  assert.equal((await readRecord(db, workerId)).openCards.length, 21);
});

test("make replacing a card with input the record refuses → its problems, and the card it would replace still waits", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const first = await make(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 700 }] }, { now, ...hand });
  if (!first.ok) assert.fail("the first card wasn't made");
  const tomorrow = { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-29", rate: 700 }] };
  assert.deepEqual(await make(db, workerId, tomorrow, { now, ...hand, replaces: first.card.id }),
    { ok: false, problems: [{ code: "future_date", item: 0, field: "date" }] });
  assert.equal(await statusOf(db, first.card.id), "open");
  assert.deepEqual((await readRecord(db, workerId)).openCards.map((c) => c.id), [first.card.id]);
});

test("reopen of a waiting card the record now refuses → its problems, and the card is crossed so the next one comes up", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const older = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 700 }] }, { now, ...hand });
  assert.ok(older.ok);
  const [taken] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 750 })).saved;
  assert.ok(taken);
  assert.deepEqual(await reopen(db, workerId, older.card.id, { now, lang: "hi" }),
    { ok: false, problems: [{ code: "duplicate", item: 0, field: "date", seq: taken.seq }] });
  assert.equal(await statusOf(db, older.card.id), "crossed");
});

test("undo of a card whose only entry a later card fixed → nothing_to_undo, and the card stays saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 }] }, { now, ...hand });
  assert.ok(made.ok);
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now });
  assert.ok(done.ok && done.saved[0]);
  await save(db, workerId, { kind: "fix", of: done.saved[0].seq, item: { kind: "work", employer: { id: e1 }, date: "2026-11-23", part: "half" } }, new Date(now.getTime() + 3_000));
  assert.deepEqual(await undo(db, workerId, made.card.id, { now: new Date(now.getTime() + 6_000) }), { ok: false, reason: "nothing_to_undo" });
  assert.equal(await statusOf(db, made.card.id), "saved");
});

test("undo of a fix that moved a day, after the old day was saved again → day_taken", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const [day] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(day);
  const fix = await save(db, workerId, { kind: "fix", of: day.seq, item: { kind: "work", employer: { id: e1 }, date: "2026-11-24" } });
  const [again] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(again);
  assert.deepEqual(await undo(db, workerId, fix.card.id, { now: new Date(now.getTime() + 7_000) }), dayTaken(again.seq));
  assert.equal(await statusOf(db, fix.card.id), "saved");
});

test("undo of a fix that moved a day to another employer, after the old day was saved again → day_taken", async (t) => {
  const { db, workerId, e1 } = await start(t);
  await save(db, workerId, { kind: "work", employer: { newName: "गुप्ता जी" }, date: "2026-11-03", rate: 600 });
  const e2 = (await readRecord(db, workerId)).employers.find((e) => e.id !== e1)?.id;
  assert.ok(e2);
  const [day] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(day);
  const fix = await save(db, workerId, { kind: "fix", of: day.seq, item: { kind: "work", employer: { id: e2 }, date: "2026-11-23" } });
  const [again] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-23", rate: 700 })).saved;
  assert.ok(again);
  assert.deepEqual(await undo(db, workerId, fix.card.id, { now: new Date(now.getTime() + 7_000) }), dayTaken(again.seq));
});

// A full day at e1 on 9 Nov, saved that evening, and a card fixing it to a half day 19 days later.
async function fixedDay(db: Db, workerId: string, e1: string) {
  const full = await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-09", rate: 700 }, ist("2026-11-09", "19:00"));
  const [x] = full.saved;
  assert.ok(x);
  const at = ist("2026-11-28", "19:00");
  const fix = await save(db, workerId, { kind: "fix", of: x.seq, item: { kind: "work", employer: { id: e1 }, date: "2026-11-09", part: "half" } }, at);
  return { fix, undoAt: new Date(at.getTime() + 5_000) };
}
const inEffectOn = (view: RecordView, date: string) =>
  filterLog(view, {}).filter((r) => r.body.date === date && r.state === "in_effect");

test("undo of a fix card brings back what it replaced: a full day at e1 saved on its date, fixed to a half day 19 days later, then undone → e1's owed is the full day's again, and filterLog's row in effect for that date is a full day with lateByDays 0", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const owed = async () => balances(await readRecord(db, workerId)).byEmployer.find((b) => b.employerId === e1)?.owedPaise;
  const { fix, undoAt } = await fixedDay(db, workerId, e1);
  assert.deepEqual(fix.saved.map((s) => s.lateByDays), [19]);
  assert.equal(await owed(), 70000 + 35000);
  assert.ok((await undo(db, workerId, fix.card.id, { now: undoAt })).ok);
  assert.equal(await owed(), 70000 + 70000);
  const rows = inEffectOn(await readRecord(db, workerId), "2026-11-09");
  assert.deepEqual(rows.map((r) => [r.body.kind === "work" && r.body.part, r.entry.lateByDays]), [["full", 0]]);
});

test("undo of a removal card brings the entry back: a day removed, then undone → boardDays rises again, and filterLog shows the day in_effect", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const days = async () => boardDays(await readRecord(db, workerId), "2026-11-28").count;
  const [day] = (await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 700 })).saved;
  assert.ok(day);
  const removal = await save(db, workerId, { kind: "removal", of: day.seq, reason: "गलत दिन" });
  assert.equal(await days(), 1);
  assert.ok((await undo(db, workerId, removal.card.id, { now: new Date(now.getTime() + 5_000) })).ok);
  assert.equal(await days(), 2);
  assert.deepEqual(inEffectOn(await readRecord(db, workerId), "2026-11-27").map((r) => r.entry.seq), [day.seq]);
});

test("the card comes back after an undo: a day saved, then undone → undo returns an open card with the same text; confirming it saves the day again and boardDays rises; confirming the undone card again → undone, and nothing more is saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const days = async () => boardDays(await readRecord(db, workerId), "2026-11-28").count;
  const first = await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-27", rate: 700 });
  const undoAt = new Date(now.getTime() + 5_000);
  const undone = await undo(db, workerId, first.card.id, { now: undoAt });
  assert.ok(undone.ok);
  assert.ok(undone.card, "undo returned no card");
  assert.equal(undone.card.status, "open");
  assert.equal(undone.card.text, first.card.text);
  assert.deepEqual((await readRecord(db, workerId)).openCards.map((c) => c.id), [undone.card.id]);
  assert.equal(await days(), 1);
  assert.ok((await confirm(db, workerId, { cardId: undone.card.id, hash: undone.card.hash }, { now: undoAt })).ok);
  assert.equal(await days(), 2);
  const count = (await readRecord(db, workerId)).entries.length;
  assert.deepEqual(await confirm(db, workerId, { cardId: first.card.id, hash: first.card.hash }, { now: undoAt }), { ok: false, reason: "undone" });
  assert.equal((await readRecord(db, workerId)).entries.length, count);
});

test("the card that comes back after undoing a fix names the restored entry: confirming it → the half day is in effect again", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const { fix, undoAt } = await fixedDay(db, workerId, e1);
  const undone = await undo(db, workerId, fix.card.id, { now: undoAt });
  assert.ok(undone.ok);
  assert.ok(undone.card, "undo returned no card");
  assert.ok((await confirm(db, workerId, { cardId: undone.card.id, hash: undone.card.hash }, { now: undoAt })).ok);
  const rows = inEffectOn(await readRecord(db, workerId), "2026-11-09");
  assert.deepEqual(rows.map((r) => r.body.kind === "work" && r.body.part), ["half"]);
});

test("a new employer exists only after confirm, and a crossed card leaves none", async (t) => {
  const { db, workerId } = await start(t);
  const names = async () => (await readRecord(db, workerId)).employers.map((e) => e.name);
  const verma = await prepare(db, workerId, { items: [{ kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-28", rate: 650 }] }, { now, ...hand });
  assert.ok(verma.ok);
  assert.deepEqual(await names(), ["शर्मा जी"]);
  assert.ok((await confirm(db, workerId, { cardId: verma.card.id, hash: verma.card.hash }, { now })).ok);
  assert.deepEqual(await names(), ["शर्मा जी", "वर्मा जी"]);
  const gupta = await prepare(db, workerId, { items: [{ kind: "work", employer: { newName: "गुप्ता जी" }, date: "2026-11-27", rate: 650 }] }, { now, ...hand });
  assert.ok(gupta.ok);
  assert.deepEqual(await cross(db, workerId, gupta.card.id, { now }), { ok: true });
  assert.deepEqual(await names(), ["शर्मा जी", "वर्मा जी"]);
});

test("reopen after midnight: a card made at 23:50 IST on 28 Nov for that day; reopen at 00:10 IST on 29 Nov → its text starts with \"कल\" and its hash is new; confirm with the old hash → stale, with the new one → saved", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] },
    { now: ist("2026-11-28", "23:50"), ...hand });
  assert.ok(made.ok);
  const after = ist("2026-11-29", "00:10");
  const reopened = await reopen(db, workerId, made.card.id, { now: after, lang: "hi" });
  assert.ok(reopened.ok, JSON.stringify(reopened));
  assert.equal(reopened.card.id, made.card.id);
  assert.match(reopened.card.text, /^कल/);
  assert.notEqual(reopened.card.hash, made.card.hash);
  assert.deepEqual(await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now: after }), { ok: false, reason: "stale" });
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: reopened.card.hash }, { now: after });
  assert.ok(done.ok, JSON.stringify(done));
  assert.deepEqual(inEffectOn(await readRecord(db, workerId), "2026-11-28").map((r) => r.entry.seq), done.saved.map((s) => s.seq));
});

test("a day saved 12 days after its date has lateByDays 12", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const { card, saved } = await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-16", rate: 700 });
  assert.deepEqual(saved.map((s) => s.lateByDays), [12]);
  const [entry] = (await readRecord(db, workerId)).entries.filter((e) => e.cardId === card.id);
  assert.equal(entry?.lateByDays, 12);
});

// Seq 1 is start's day. Then a range (2 to 4), a fix of 2 (5), a removal of 3 (6), a payment (7), a day at a new
// employer (8), and the fix's undo (9).
async function runOfSaves(db: Db, workerId: string, e1: string) {
  await save(db, workerId, { kind: "work", employer: { id: e1 }, date: "2026-11-25", to: "2026-11-27", rate: 700 });
  const fix = await save(db, workerId, { kind: "fix", of: 2, item: { kind: "work", employer: { id: e1 }, date: "2026-11-25", part: "half" } });
  await save(db, workerId, { kind: "removal", of: 3, reason: "गलत दिन" });
  await save(db, workerId, { kind: "payment", employer: { id: e1 }, date: "2026-11-28", amount: 1000, note: "हफ़्ते का" });
  await save(db, workerId, { kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-28", rate: 650 });
  assert.ok((await undo(db, workerId, fix.card.id, { now: new Date(now.getTime() + 5_000) })).ok);
}

test("verifyChain is ok after a run of saves", async (t) => {
  const { db, workerId, e1 } = await start(t);
  await runOfSaves(db, workerId, e1);
  assert.deepEqual(await verifyChain(db, workerId), { ok: true, count: 9 });
});

// Drizzle wraps the driver's error; the database's own message is its cause.
const appendOnly = (err: unknown) => err instanceof Error && err.cause instanceof Error && err.cause.message === "entries are append-only";

test("a save through the worker id in upper case leaves a chain that verifies under either spelling", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const upper = workerId.toUpperCase();
  await save(db, upper, { kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 });
  assert.deepEqual(await verifyChain(db, workerId), { ok: true, count: 2 });
  assert.deepEqual(await verifyChain(db, upper), { ok: true, count: 2 });
});

test("the database refuses `UPDATE entries` (the trigger)", async (t) => {
  const { db, workerId } = await start(t);
  await assert.rejects(db.update(entries).set({ lateByDays: 99 }).where(eq(entries.workerId, workerId)), appendOnly);
  assert.deepEqual((await readRecord(db, workerId)).entries.map((e) => e.lateByDays), [0]);
});

test("tamper: `ALTER TABLE entries DISABLE TRIGGER entries_append_only`, change one row's body, then verifyChain → { ok: false, seq: that row }", async (t) => {
  const { db, workerId, e1 } = await start(t);
  await runOfSaves(db, workerId, e1);
  await db.execute(sql`ALTER TABLE entries DISABLE TRIGGER entries_append_only`);
  await db.update(entries).set({ body: { kind: "work", employerId: e1, date: "2026-11-27", part: "full", ratePaise: 90000 } })
    .where(and(eq(entries.workerId, workerId), eq(entries.seq, 4)));
  assert.deepEqual(await verifyChain(db, workerId), { ok: false, seq: 4 });
});

test("tamper: delete one row (the trigger refuses only UPDATE), then verifyChain → { ok: false, seq: the row after it }", async (t) => {
  const { db, workerId, e1 } = await start(t);
  await runOfSaves(db, workerId, e1);
  await db.delete(entries).where(and(eq(entries.workerId, workerId), eq(entries.seq, 4)));
  assert.deepEqual(await verifyChain(db, workerId), { ok: false, seq: 5 });
});

test("preview reads a card back as prepare does, with the same draft, and stores nothing", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const input = { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-28", rate: 700 }] };
  const seen = await preview(db, workerId, input, now, "hi");
  const made = await prepare(db, workerId, input, { now, ...hand });
  assert.ok(made.ok);
  assert.deepEqual(seen, { ok: true, text: made.card.text, say: made.card.say, draft: made.card.draft });
  assert.deepEqual(await preview(db, workerId, { items: [] }, now, "hi"), { ok: false, problems: [{ code: "bad_input", field: "items" }] });
  assert.deepEqual((await readRecord(db, workerId)).openCards.map((c) => c.id), [made.card.id]);
});

test("a card id that names none of this worker's cards → not_found: an unknown id, another worker's card, an id that isn't a uuid", async (t) => {
  const { db, workerId } = await start(t);
  const other = await seedWorker(db, "empty", now);
  const theirs = await prepare(db, other, { items: [{ kind: "work", employer: { newName: "गुप्ता जी" }, date: "2026-11-28", rate: 650 }] }, { now, ...hand });
  assert.ok(theirs.ok);
  for (const cardId of [randomUUID(), theirs.card.id, "not-a-card"]) {
    assert.deepEqual(await confirm(db, workerId, { cardId, hash: theirs.card.hash }, { now }), { ok: false, reason: "not_found" });
    assert.deepEqual(await undo(db, workerId, cardId, { now }), { ok: false, reason: "not_found" });
    assert.deepEqual(await cross(db, workerId, cardId, { now }), { ok: false, reason: "not_found" });
    assert.deepEqual(await reopen(db, workerId, cardId, { now, lang: "hi" }), { ok: false, reason: "not_found" });
  }
  assert.deepEqual((await readRecord(db, other)).openCards.map((c) => c.id), [theirs.card.id]);
});

test("a body's text is saved in NFC", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const { card } = await save(db, workerId, { kind: "payment", employer: { id: e1 }, date: "2026-11-28", amount: 1000, note: "ऩ" });
  const body = (await readRecord(db, workerId)).entries.find((e) => e.cardId === card.id)?.body;
  assert.ok(body?.kind === "payment");
  assert.equal(body.note, "ऩ"); // न and nukta, composed
});

// What an entry takes from its card, and when it was received and confirmed.
const provenanceOf = ({ cardId, source, conversationId, transcript, receivedAt, confirmedAt }: Entry) =>
  ({ cardId, source, conversationId, transcript, receivedAt, confirmedAt });

// A card the agent made a minute before `now`, from what it heard, for 26 and 27 Nov at e1, confirmed at `now`.
const heard = "परसों और कल शर्मा जी के यहाँ पूरा दिन";
const madeAt = new Date(now.getTime() - 60_000);
async function agentRange(db: Db, workerId: string, e1: string) {
  const made = await prepare(db, workerId, { items: [{ kind: "work", employer: { id: e1 }, date: "2026-11-26", to: "2026-11-27", rate: 700 }] },
    { now: madeAt, source: "agent", lang: "hi", conversationId: "conv-1", transcript: heard });
  assert.ok(made.ok);
  const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now });
  assert.ok(done.ok);
  return { card: made.card, saved: done.saved };
}

test("a confirm's entries carry the card's id, source, conversation id and transcript, received at the card's createdAt and confirmed at the confirm's time", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const { card } = await agentRange(db, workerId, e1);
  const own = (await readRecord(db, workerId)).entries.filter((e) => e.cardId === card.id);
  const expected = { cardId: card.id, source: "agent", conversationId: "conv-1", transcript: heard,
    receivedAt: madeAt.toISOString(), confirmedAt: now.toISOString() };
  assert.deepEqual(own.map(provenanceOf), [expected, expected]);
});

test("undo leaves a day a later card fixed, and makes no card when the range would duplicate that fix; the one entry it appends carries the card's id, source, conversation id and transcript, received and confirmed at the undo's time", async (t) => {
  const { db, workerId, e1 } = await start(t);
  const range = await agentRange(db, workerId, e1);
  const [first, second] = range.saved;
  assert.ok(first && second);
  const fixAt = new Date(now.getTime() + 3_000);
  await save(db, workerId, { kind: "fix", of: first.seq, item: { kind: "work", employer: { id: e1 }, date: "2026-11-26", part: "half" } }, fixAt);
  const before = (await readRecord(db, workerId)).entries.length;
  const undoAt = new Date(now.getTime() + 6_000);
  assert.deepEqual(await undo(db, workerId, range.card.id, { now: undoAt }), { ok: true, outcome: "reversed", reversed: [second.seq] });
  assert.deepEqual(await confirm(db, workerId, { cardId: range.card.id, hash: range.card.hash }, { now: undoAt }), { ok: false, reason: "undone" });
  const appended = (await readRecord(db, workerId)).entries.slice(before);
  assert.deepEqual(appended.map((e) => ({ body: e.body, ...provenanceOf(e) })), [{ body: { kind: "removal", of: second.seq, reason: "undone" },
    cardId: range.card.id, source: "agent", conversationId: "conv-1", transcript: heard,
    receivedAt: undoAt.toISOString(), confirmedAt: undoAt.toISOString() }]);
});
