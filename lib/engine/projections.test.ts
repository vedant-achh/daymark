import test from "node:test";
import assert from "node:assert/strict";
import { addDays } from "./dates.ts";
import { aggregatorDays, balances, boardDays, dayMarks, filterLog, inEffect, monthMarks } from "./projections.ts";
import type { BaseBody, Employer, Entry, EntryBody, RecordView } from "./types.ts";

const e1: Employer = { id: "e1", name: "शर्मा जी", aliases: ["Sharma ji"], phone: null, site: null, kind: "construction" };
const e2: Employer = { id: "e2", name: "वर्मा जी", aliases: [], phone: null, site: null, kind: "construction" };
const eo: Employer = { id: "eo", name: "घर का काम", aliases: [], phone: null, site: null, kind: "other" };
const p1: Employer = { id: "p1", name: "Zomato", aliases: [], phone: null, site: null, kind: "platform" };
const p2: Employer = { id: "p2", name: "Swiggy", aliases: [], phone: null, site: null, kind: "platform" };

const entry = (seq: number, body: EntryBody, transcript: string | null = null): Entry => ({
  seq, body, cardId: null, source: "seed", conversationId: null, transcript, receivedAt: "", confirmedAt: "",
  lateByDays: 0, prevHash: "", hash: "",
});
const view = (bodies: EntryBody[], employers: Employer[] = [e1, e2, eo, p1, p2]): RecordView => ({
  worker: { id: "w", slug: null, name: "रमेश", lang: "hi", pack: "construction", state: "", city: "", dob: null, demo: false },
  employers,
  entries: bodies.map((b, i) => entry(i + 1, b)),
});
const work = (date: string, ratePaise = 60000, over: Partial<BaseBody & { kind: "work" }> = {}): BaseBody =>
  ({ kind: "work", employerId: "e1", date, part: "full", ratePaise, ...over });
const day = (employerId: string, date: string): BaseBody => ({ kind: "platform_day", employerId, date });
const money = (kind: "payment" | "advance" | "deduction", date: string, amountPaise: number, employerId = "e1"): BaseBody =>
  ({ kind, employerId, date, amountPaise });
const bal = (v: RecordView, id = "e1") => balances(v).byEmployer.find((b) => b.employerId === id)!;

test("frozen rates: a later higher rate does not reprice earlier days", () => {
  const v = view([work("2026-11-23"), work("2026-11-24"), work("2026-11-25"), work("2026-11-26"), work("2026-11-30", 70000)]);
  const b = bal(v);
  assert.equal(b.workedPaise, 4 * 60000 + 70000);
  assert.equal(b.ratePaise, 70000);
  assert.deepEqual(b.periods, [
    { ratePaise: 60000, from: "2026-11-23", to: "2026-11-26", fullDays: 4, halfDays: 0, paise: 240000 },
    { ratePaise: 70000, from: "2026-11-30", to: "2026-11-30", fullDays: 1, halfDays: 0, paise: 70000 },
  ]);
});

test("a half day at 725 rupees is 36250 paise", () => {
  const b = bal(view([work("2026-11-23", 72500, { part: "half" })]));
  assert.equal(b.workedPaise, 36250);
  assert.equal(b.halfDays, 1);
  assert.equal(b.fullDays, 0);
});

test("overtime is added on top of the day pay, and kept out of the period", () => {
  const b = bal(view([work("2026-11-23", 60000, { overtimePaise: 10000 })]));
  assert.equal(b.workedPaise, 60000);
  assert.equal(b.overtimePaise, 10000);
  assert.equal(b.owedPaise, 70000);
  assert.equal(b.periods[0]!.paise, 60000);
});

test("advance 500 and payment 2000 come off what is owed", () => {
  const days = Array.from({ length: 10 }, (_, i) => work(`2026-11-${String(10 + i).padStart(2, "0")}`));
  const b = bal(view([...days, money("advance", "2026-11-12", 50000), money("payment", "2026-11-15", 200000)]));
  assert.equal(b.workedPaise, 600000);
  assert.equal(b.owedPaise, 600000 - 250000);
  assert.equal(b.advancePaise, 50000);
  assert.equal(b.paidPaise, 200000);
});

test("a deduction comes off, and an overpaid balance goes negative", () => {
  const b = bal(view([work("2026-11-23"), money("deduction", "2026-11-24", 10000), money("payment", "2026-11-25", 100000)]));
  assert.equal(b.deductionPaise, 10000);
  assert.equal(b.owedPaise, 60000 - 10000 - 100000);
});

test("lastPayment is the latest payment; advances do not count, and the higher seq wins a tie", () => {
  const b = bal(view([
    money("payment", "2026-11-20", 1000), money("payment", "2026-11-20", 2000),
    money("payment", "2026-11-10", 9000), money("advance", "2026-11-28", 5000),
  ]));
  assert.deepEqual(b.lastPayment, { date: "2026-11-20", amountPaise: 2000 });
});

test("removing a payment restores the balance", () => {
  const before = view([work("2026-11-23"), money("payment", "2026-11-24", 20000)]);
  assert.equal(bal(before).owedPaise, 40000);
  const after = view([work("2026-11-23"), money("payment", "2026-11-24", 20000), { kind: "removal", of: 2, reason: "गलती" }]);
  assert.equal(bal(after).owedPaise, 60000);
  assert.equal(bal(after).lastPayment, null);
});

test("a fix moves a day from e1 to e2", () => {
  const v = view([work("2026-11-23"), { kind: "fix", of: 1, body: work("2026-11-23", 60000, { employerId: "e2" }) }]);
  assert.equal(bal(v, "e1").workedPaise, 0);
  assert.equal(bal(v, "e2").workedPaise, 60000);
});

test("a removal of a fix takes the day out, and the replaced entry stays out", () => {
  const v = view([
    work("2026-11-23"),
    { kind: "fix", of: 1, body: work("2026-11-23", 60000, { employerId: "e2" }) },
    { kind: "removal", of: 2, reason: "गलती" },
  ]);
  assert.equal(bal(v, "e1").workedPaise, 0);
  assert.equal(bal(v, "e2").workedPaise, 0);
});

test("a removal of a removal brings back the entry the first one took out", () => {
  const v = view([
    work("2026-11-23"),
    { kind: "removal", of: 1, reason: "गलती" },
    { kind: "removal", of: 2, reason: "undo" },
  ]);
  assert.equal(bal(v).workedPaise, 60000);
  assert.deepEqual(inEffect(v.entries).map((x) => x.seq), [1]);
});

test("inEffect stays in ascending seq when a removal of a removal restores the first entry", () => {
  const v = view([
    work("2026-11-23"),
    work("2026-11-24"),
    { kind: "removal", of: 1, reason: "गलती" },
    { kind: "removal", of: 3, reason: "undo" },
  ]);
  assert.deepEqual(inEffect(v.entries).map((x) => x.seq), [1, 2]);
});

test("inEffect returns bodies in ascending seq, carrying a fix's replacement body", () => {
  const v = view([work("2026-11-23"), work("2026-11-24"), { kind: "fix", of: 1, body: work("2026-11-22") }]);
  const eff = inEffect([...v.entries].reverse());
  assert.deepEqual(eff.map((x) => x.seq), [2, 3]);
  assert.equal((eff[1]!.body as { date: string }).date, "2026-11-22");
});

test("totalOwedPaise equals the sum of every employer's owed", () => {
  const v = view([work("2026-11-23"), work("2026-11-24", 50000, { employerId: "e2" }), money("payment", "2026-11-25", 30000)]);
  const r = balances(v);
  assert.equal(r.totalOwedPaise, 30000 + 50000);
  assert.equal(r.totalOwedPaise, r.byEmployer.reduce((s, b) => s + b.owedPaise, 0));
});

test("balances lists every employer in order, with zeros for one with nothing logged", () => {
  const b = balances(view([work("2026-11-23")])).byEmployer;
  assert.deepEqual(b.map((x) => x.employerId), ["e1", "e2", "eo", "p1", "p2"]);
  assert.deepEqual(b[1], {
    employerId: "e2", workedPaise: 0, overtimePaise: 0, paidPaise: 0, advancePaise: 0, deductionPaise: 0, owedPaise: 0,
    fullDays: 0, halfDays: 0, earnedPaise: 0, platformDays: 0, ratePaise: null, lastPayment: null, periods: [],
  });
});

test("a skipped calendar day does not end a rate period", () => {
  const b = bal(view([work("2026-11-23"), work("2026-11-26")]));
  assert.equal(b.periods.length, 1);
  assert.equal(b.periods[0]!.fullDays, 2);
});

test("platform days count by distinct date and sum earned paise, a missing amount counting 0", () => {
  const v = view([
    { kind: "platform_day", employerId: "p1", date: "2026-11-23", earnedPaise: 80000 },
    { kind: "platform_day", employerId: "p1", date: "2026-11-23", earnedPaise: 20000 },
    day("p1", "2026-11-24"),
  ]);
  const b = bal(v, "p1");
  assert.equal(b.platformDays, 2);
  assert.equal(b.earnedPaise, 100000);
});

test("a day with person is in neither the balances nor the board days", () => {
  const v = view([work("2026-11-23", 60000, { person: "सुनीता" })]);
  assert.equal(bal(v).workedPaise, 0);
  assert.equal(bal(v).fullDays, 0);
  assert.equal(boardDays(v, "2026-11-30").count, 0);
  assert.equal(monthMarks(v, "2026-11", "2026-11-30")[22]!.mark, "none");
});

test("boardDays, asOf 2026-11-30: 2025-11-30 counts, 2025-11-29 doesn't", () => {
  const r = boardDays(view([work("2025-11-29"), work("2025-11-30"), work("2026-11-30")]), "2026-11-30");
  assert.equal(r.from, "2025-11-30");
  assert.equal(r.to, "2026-11-30");
  assert.deepEqual(r.dates, ["2025-11-30", "2026-11-30"]);
  assert.equal(r.count, 2);
});

test("boardDays: a half day counts once; two employers on one date count once; other employers go to notCounted", () => {
  const r = boardDays(view([
    work("2026-11-23", 60000, { part: "half" }),
    work("2026-11-24"), work("2026-11-24", 50000, { employerId: "e2", part: "half" }),
    work("2026-11-25", 60000, { employerId: "eo" }), work("2026-11-26", 60000, { employerId: "eo" }),
    work("2026-11-26"),
  ]), "2026-11-30");
  assert.deepEqual(r.dates, ["2026-11-23", "2026-11-24", "2026-11-26"]);
  assert.equal(r.count, 3);
  assert.deepEqual(r.halfDayDates, ["2026-11-23"]);
  assert.deepEqual(r.notCounted, [{ employerId: "eo", days: 2 }]);
});

test("boardDays: a removed day doesn't count; a fixed day counts once, at its new date", () => {
  const r = boardDays(view([
    work("2026-11-23"), { kind: "removal", of: 1, reason: "गलती" },
    work("2026-11-24"), { kind: "fix", of: 3, body: work("2026-11-25") },
  ]), "2026-11-30");
  assert.deepEqual(r.dates, ["2026-11-25"]);
  assert.equal(r.count, 1);
});

test("aggregatorDays: the financial year edges are 31 March and 1 April", () => {
  const v = view([day("p1", "2026-03-31"), day("p1", "2026-04-01")]);
  const old = aggregatorDays(v, { start: "2025-04-01", end: "2026-03-31" });
  const next = aggregatorDays(v, { start: "2026-04-01", end: "2027-03-31" });
  assert.deepEqual(old.perEmployer, [{ employerId: "p1", days: 1 }, { employerId: "p2", days: 0 }]);
  assert.equal(old.total, 1);
  assert.equal(next.total, 1);
  assert.deepEqual(next.perEmployer, [{ employerId: "p1", days: 1 }, { employerId: "p2", days: 0 }]);
});

test("aggregatorDays: one date on two platforms counts 2; 90 on one is enough; 60 + 59 is not; 61 + 59 is", () => {
  const fy = { start: "2026-04-01", end: "2027-03-31" };
  const both = aggregatorDays(view([day("p1", "2026-05-01"), day("p2", "2026-05-01")]), fy);
  assert.equal(both.total, 2);
  assert.equal(both.enough, false);
  const dates = (n: number) => Array.from({ length: n }, (_, i) => addDays("2026-04-01", i));
  const on = (id: string, n: number) => dates(n).map((d) => day(id, d));
  assert.equal(aggregatorDays(view(on("p1", 90)), fy).enough, true);
  assert.equal(aggregatorDays(view(on("p1", 89)), fy).enough, false);
  assert.equal(aggregatorDays(view([...on("p1", 60), ...on("p2", 59)]), fy).enough, false);
  assert.equal(aggregatorDays(view([...on("p1", 61), ...on("p2", 59)]), fy).enough, true);
});

test("monthMarks for 2026-11 with today 2026-11-28: the 29th and 30th are future; a half day is half", () => {
  const v = view([work("2026-11-02", 60000, { part: "half" }), work("2026-11-03"), day("p1", "2026-11-04"), work("2026-11-05", 60000, { part: "half" }), work("2026-11-05")]);
  const m = monthMarks(v, "2026-11", "2026-11-28");
  assert.equal(m.length, 30);
  assert.equal(m[0]!.date, "2026-11-01");
  assert.deepEqual(m.map((d) => d.mark).slice(0, 5), ["none", "half", "full", "full", "full"]);
  assert.deepEqual(m.slice(27).map((d) => d.mark), ["none", "future", "future"]);
});

test("monthMarks narrows to one employer", () => {
  const v = view([work("2026-11-03"), work("2026-11-04", 50000, { employerId: "e2" })]);
  const m = monthMarks(v, "2026-11", "2026-11-28", { employerId: "e2" });
  assert.equal(m[2]!.mark, "none");
  assert.equal(m[3]!.mark, "full");
});

test("monthMarks narrows to one kind of employer, so a strip marks only the days its line counts", () => {
  const v = view([work("2026-11-02"), work("2026-11-03", 60000, { employerId: "eo" }), day("p1", "2026-11-04")]);
  const marks = (kind: Employer["kind"]) => monthMarks(v, "2026-11", "2026-11-28", { kind }).slice(1, 4).map((d) => d.mark);
  assert.deepEqual(marks("construction"), ["full", "none", "none"]);
  assert.deepEqual(marks("platform"), ["none", "none", "full"]);
});

test("dayMarks: four Monday-start weeks across a month's end, with the days after today future", () => {
  const v = view([work("2026-11-09"), work("2026-11-30", 60000, { part: "half" }), day("p1", "2026-12-01")]);
  const m = dayMarks(v, "2026-11-09", "2026-12-06", "2026-12-03");
  assert.equal(m.length, 28);
  assert.deepEqual([m[0], m[21], m[22], m[23], m[24], m[25], m[27]], [
    { date: "2026-11-09", mark: "full" },
    { date: "2026-11-30", mark: "half" },
    { date: "2026-12-01", mark: "full" },
    { date: "2026-12-02", mark: "none" },
    { date: "2026-12-03", mark: "none" },
    { date: "2026-12-04", mark: "future" },
    { date: "2026-12-06", mark: "future" },
  ]);
});

test("monthMarks still gives every date of its month, as dayMarks from the 1st to the last", () => {
  const v = view([work("2026-11-03"), work("2027-02-28", 60000, { part: "half" })]);
  assert.deepEqual(monthMarks(v, "2026-11", "2026-11-28"), dayMarks(v, "2026-11-01", "2026-11-30", "2026-11-28"));
  assert.deepEqual(["2026-12", "2027-02", "2028-02"].map((month) => monthMarks(v, month, "2028-12-31").length), [31, 28, 29]);
  assert.deepEqual(monthMarks(v, "2027-02", "2028-12-31").at(-1), { date: "2027-02-28", mark: "half" });
});

test("filterLog: a fixed entry shows fixed with fixedBy, its fix row is in_effect, a removed entry shows removed with its reason", () => {
  const v = view([
    work("2026-11-23"),
    { kind: "fix", of: 1, body: work("2026-11-24") },
    work("2026-11-20", 60000, { employerId: "e2" }),
    { kind: "removal", of: 3, reason: "गलती से लिखा" },
  ]);
  const rows = filterLog(v, {});
  assert.deepEqual(rows.map((r) => [r.entry.seq, r.state]), [[2, "in_effect"], [1, "fixed"], [3, "removed"]]);
  assert.equal(rows[1]!.fixedBy, 2);
  assert.equal(rows[2]!.removedReason, "गलती से लिखा");
  assert.equal((rows[0]!.body as { date: string }).date, "2026-11-24");
});

test("filterLog: sorts newest first by date then seq, and filters by employer, kind and month", () => {
  const v = view([
    work("2026-11-23"), money("payment", "2026-11-23", 1000), work("2026-10-31"), work("2026-11-02", 60000, { employerId: "e2" }),
  ]);
  assert.deepEqual(filterLog(v, {}).map((r) => r.entry.seq), [2, 1, 4, 3]);
  assert.deepEqual(filterLog(v, { employerId: "e2" }).map((r) => r.entry.seq), [4]);
  assert.deepEqual(filterLog(v, { kind: "payment" }).map((r) => r.entry.seq), [2]);
  assert.deepEqual(filterLog(v, { month: "2026-10" }).map((r) => r.entry.seq), [3]);
});

test("filterLog: q matches the alias, the note and the transcript; an empty q filters nothing", () => {
  const v: RecordView = {
    ...view([work("2026-11-23"), work("2026-11-24", 60000, { employerId: "e2", note: "Cement ka kaam" })]),
  };
  v.entries[0] = entry(1, work("2026-11-23"), "आज शर्मा जी के यहाँ");
  assert.deepEqual(filterLog(v, { q: "sharma" }).map((r) => r.entry.seq), [1]);
  assert.deepEqual(filterLog(v, { q: "CEMENT" }).map((r) => r.entry.seq), [2]);
  assert.deepEqual(filterLog(v, { q: "यहाँ" }).map((r) => r.entry.seq), [1]);
  assert.equal(filterLog(v, { q: " ! " }).length, 2);
  assert.equal(filterLog(v, { q: "nothing" }).length, 0);
});
