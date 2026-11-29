import test, { after } from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { demoWeek, todayIST } from "../engine/dates.ts";
import { aggregatorDays, balances, boardDays, inEffect } from "../engine/projections.ts";
import type { RecordView } from "../engine/types.ts";
import { getWorker, listEmployers, readRecord, verifyChain } from "./read.ts";
import { seed, seedWorker } from "./seed.ts";

test("seed makes the two demo workers once", async () => {
  const { db, close } = await freshDb();
  const now = new Date("2026-11-27T12:00:00Z");
  await seed(db, now);
  await seed(db, now);
  const ramesh = await getWorker(db, "ramesh");
  assert.equal(ramesh?.name, "रमेश कुमार");
  assert.equal(ramesh?.pack, "construction");
  assert.deepEqual((await listEmployers(db, ramesh!.id)).map((e) => e.name).sort(),
    ["गुप्ता जी", "विकास जी (घर का काम)", "शर्मा जी"].sort());
  const selvi = await getWorker(db, "selvi");
  assert.equal(selvi?.pack, "gig");
  assert.equal((await listEmployers(db, selvi!.id)).length, 2);
  await close();
});

// The tests below share one seeded database: seeding is the slow part.
const { db, close } = await freshDb();
after(close);
await seed(db, new Date("2026-11-27T12:00:00Z")); // Friday 27 Nov, 17:30 IST
const idOf = async (slug: string) => {
  const worker = await getWorker(db, slug);
  assert.ok(worker, slug);
  return worker.id;
};

test("Ramesh: boardDays(asOf \"2026-11-27\").count === 84; owed for शर्मा जी 370000, गुप्ता जी 0, विकास जी 0", async () => {
  const view = await readRecord(db, await idOf("ramesh"));
  const board = boardDays(view, "2026-11-27");
  assert.equal(board.count, 84);
  // The Wednesday five weeks before the demo week, 16 to 21 November, fixed to a half day.
  assert.deepEqual(board.halfDayDates, ["2026-10-14"]);
  const owed = (name: string) => {
    const employer = view.employers.find((e) => e.name === name);
    assert.ok(employer, name);
    return balances(view).byEmployer.find((b) => b.employerId === employer.id)?.owedPaise;
  };
  assert.equal(owed("शर्मा जी"), 370000);
  assert.equal(owed("गुप्ता जी"), 0);
  assert.equal(owed("विकास जी (घर का काम)"), 0);
});

test("Ramesh: exactly one entry has lateByDays above 7, and it is 12", async () => {
  const view = await readRecord(db, await idOf("ramesh"));
  assert.deepEqual(view.entries.filter((e) => e.lateByDays > 7).map((e) => e.lateByDays), [12]);
});

test("Selvi: aggregatorDays for fy 2026-27 gives Swiggy 74, Zomato 51, total 125, enough true; fy 2025-26 gives Swiggy 30", async () => {
  const view = await readRecord(db, await idOf("selvi"));
  const daysAt = (fy: { start: string; end: string }, name: string) => {
    const employer = view.employers.find((e) => e.name === name);
    assert.ok(employer, name);
    return aggregatorDays(view, fy).perEmployer.find((p) => p.employerId === employer.id)?.days;
  };
  const thisYear = { start: "2026-04-01", end: "2027-03-31" };
  assert.equal(daysAt(thisYear, "Swiggy"), 74);
  assert.equal(daysAt(thisYear, "Zomato"), 51);
  const { total, enough } = aggregatorDays(view, thisYear);
  assert.deepEqual({ total, enough }, { total: 125, enough: true });
  assert.equal(daysAt({ start: "2025-04-01", end: "2026-03-31" }, "Swiggy"), 30);
});

test("verifyChain is ok for both workers", async () => {
  // Ramesh: 84 days, a fix, 26 payments, an advance, and five Vikas days with a removal and a payment. Selvi: 74 + 51 + 30.
  for (const [slug, count] of [["ramesh", 119], ["selvi", 155]] as const) {
    assert.deepEqual(await verifyChain(db, await idOf(slug)), { ok: true, count });
  }
});

// Ramesh seeded at 19:00 IST on a Monday, a Wednesday, a Saturday and a Sunday. Each one's demo week is 23 to 28
// November, the week the video's sentence fills. The tests await this rather than the file: node:test runs after(close)
// as soon as every test registered so far has finished, which could close the database while the seeding still runs.
const demoSeeds = (async () => {
  const seeds: Array<{ today: string; view: RecordView }> = [];
  for (const date of ["2026-11-30", "2026-12-02", "2026-11-28", "2026-11-29"]) {
    const now = new Date(`${date}T19:00:00+05:30`);
    seeds.push({ today: todayIST(now), view: await readRecord(db, await seedWorker(db, "ramesh", now)) });
  }
  return seeds;
})();
const employerId = (view: RecordView, name: string) => {
  const employer = view.employers.find((e) => e.name === name);
  assert.ok(employer, name);
  return employer.id;
};

test("the demo week holds no Sharma entries", async () => {
  for (const { today, view } of await demoSeeds) {
    const { monday, saturday } = demoWeek(today);
    const sharma = employerId(view, "शर्मा जी");
    const days = inEffect(view.entries).flatMap(({ body }) =>
      body.kind === "work" && body.employerId === sharma && body.date >= monday && body.date <= saturday ? [body.date] : []);
    assert.deepEqual(days, [], today);
  }
});

test("Ramesh's balances don't move", async () => {
  for (const { today, view } of await demoSeeds) {
    const owed = new Map(balances(view).byEmployer.map((b) => [b.employerId, b.owedPaise]));
    for (const [name, paise] of [["शर्मा जी", 370000], ["गुप्ता जी", 0], ["विकास जी (घर का काम)", 0]] as const) {
      assert.equal(owed.get(employerId(view, name)), paise, `${today} ${name}`);
    }
  }
});

test("the board count stays 84 of 90", async () => {
  for (const { today, view } of await demoSeeds) assert.equal(boardDays(view, today).count, 84, today);
});

test("one Monday is still saved late", async () => {
  for (const { today, view } of await demoSeeds) {
    assert.deepEqual(view.entries.filter((e) => e.lateByDays > 7).map((e) => e.lateByDays), [12], today);
  }
});

test("Selvi doesn't move", async () => {
  const view = await readRecord(db, await seedWorker(db, "selvi", new Date("2026-11-30T19:00:00+05:30")));
  const days = inEffect(view.entries).flatMap(({ body }) => (body.kind === "platform_day" ? [body.date] : []));
  assert.equal(days.toSorted().at(-1), "2026-11-28");
});
