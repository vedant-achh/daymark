import test from "node:test";
import assert from "node:assert/strict";
import { entry, ramesh } from "./fixture.ts";
import { pendingMoney, waitingTotals } from "./pending.ts";
import type { EntryBody, RecordView } from "./types.ts";

const day = (date: string, extra: object = {}): EntryBody =>
  ({ kind: "work", employerId: "e1", date, part: "full", ratePaise: 70000, ...extra }) as EntryBody;
const money = (kind: "payment" | "advance" | "deduction", date: string, rupees: number, employerId = "e1"): EntryBody =>
  ({ kind, employerId, date, amountPaise: rupees * 100 });
const record = (...bodies: EntryBody[]): RecordView => ({ ...ramesh, entries: bodies.map((b, i) => entry(i + 1, b)) });
const TODAY = "2026-11-28";

test("a payment pays the oldest days first, and a day it only part-covers is part paid", () => {
  // Three days at 700, then 1,000 paid: day 1 paid, day 2 paid 300 of 700, day 3 untouched.
  const p = pendingMoney(record(day("2026-11-10"), day("2026-11-11"), day("2026-11-12"), money("payment", "2026-11-13", 1000)), "e1", TODAY)!;
  assert.deepEqual(p.days.map((d) => [d.date, d.state, d.paidPaise]), [
    ["2026-11-10", "paid", 70000], ["2026-11-11", "partly", 30000], ["2026-11-12", "unpaid", 0],
  ]);
  assert.equal(p.owedPaise, 110000);
});

test("how long a day has waited counts from its date to today, and the oldest unpaid day is named", () => {
  const p = pendingMoney(record(day("2026-11-10"), day("2026-11-20"), money("payment", "2026-11-21", 700)), "e1", TODAY)!;
  assert.equal(p.oldestWaiting?.date, "2026-11-20");
  assert.equal(p.oldestWaiting?.waitingDays, 8);
  assert.equal(p.days[0]?.waitingDays, 0); // a paid day waits no longer
});

test("each payment says which days it covered and what it left over", () => {
  const p = pendingMoney(record(day("2026-11-10"), day("2026-11-11"), money("payment", "2026-11-12", 400), money("payment", "2026-11-13", 1200)), "e1", TODAY)!;
  const [first, second] = p.credits;
  assert.deepEqual(first?.coveredDates, ["2026-11-10"]); // 400 of the first day
  assert.equal(first?.leftoverPaise, 0);
  assert.deepEqual(second?.coveredDates, ["2026-11-10", "2026-11-11"]); // 300 finishes day 1, 700 pays day 2, 200 is over
  assert.equal(second?.leftoverPaise, 20000);
});

test("a payment with no day left to pay is all left over, and the account reads as paid ahead", () => {
  const p = pendingMoney(record(day("2026-11-10"), money("payment", "2026-11-11", 1000)), "e1", TODAY)!;
  assert.equal(p.owedPaise, -30000);
  assert.equal(p.aheadPaise, 30000);
  assert.equal(p.waitingDays, 0);
});

test("an advance or a deduction covers days exactly as a payment does, and overtime is part of the day", () => {
  const p = pendingMoney(record(day("2026-11-10", { overtimePaise: 10000 }), money("advance", "2026-11-09", 500), money("deduction", "2026-11-11", 100)), "e1", TODAY)!;
  assert.equal(p.days[0]?.paise, 80000);
  assert.equal(p.days[0]?.paidPaise, 60000);
  assert.equal(p.owedPaise, 20000);
});

test("a co-worker's day, a removed entry and another employer's money change nothing", () => {
  const view = record(day("2026-11-10"), day("2026-11-11", { person: "राजू" }), money("payment", "2026-11-12", 700, "e2"));
  const p = pendingMoney(view, "e1", TODAY)!;
  assert.equal(p.days.length, 1);
  assert.equal(p.owedPaise, 70000);
});

test("a platform has no wages to wait for", () => {
  assert.equal(pendingMoney({ ...ramesh, employers: [{ ...ramesh.employers[0]!, kind: "platform" }] }, "e1", TODAY), null);
});

test("waitingTotals adds up what is owed across employers and names the longest wait", () => {
  const view = record(day("2026-11-01"), day("2026-11-20", { employerId: "e2" }), day("2026-11-21", { employerId: "e2" }), money("payment", "2026-11-22", 700, "e2"));
  const totals = waitingTotals(view, TODAY);
  assert.equal(totals.owedPaise, 70000 + 70000);
  assert.equal(totals.employers, 2);
  assert.equal(totals.longest?.waitingDays, 27);
  assert.equal(totals.longest?.employerId, "e1");
});
