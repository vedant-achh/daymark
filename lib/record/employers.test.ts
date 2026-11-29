import test from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { orderedBalances } from "../engine/projections.ts";
import { listEmployers, readRecord } from "./read.ts";
import { addEmployer, editEmployer, preview } from "./record.ts";
import { seedWorker } from "./seed.ts";

const now = new Date("2026-11-28T13:00:00Z");

async function start(t: TestContext, as: "ramesh" | "selvi" | "empty") {
  const { db, close } = await freshDb();
  t.after(close);
  const workerId = await seedWorker(db, as, now);
  return { db, workerId };
}

const named = (name: string, more: object = {}) => ({ name, aliases: [], phone: "", site: "", ...more });

test("addEmployer adds a name, other names, a phone and a site, trimmed, as the pack's kind of employer", async (t) => {
  const { db, workerId } = await start(t, "empty");
  const added = await addEmployer(db, workerId, { name: " वर्मा जी ", aliases: [" verma "], phone: "+91 ९८७६५ 43210", site: "रोहिणी सेक्टर 7" });
  assert.ok(added.ok, JSON.stringify(added));
  const { id, ...rest } = added.employer;
  assert.deepEqual(rest, { name: "वर्मा जी", aliases: ["verma"], phone: "+91 98765 43210", site: "रोहिणी सेक्टर 7", kind: "construction" });
  assert.deepEqual((await listEmployers(db, workerId)).map((e) => e.id), [id]);
  // Left empty, the phone and the site are no phone and no site.
  const bare = await addEmployer(db, workerId, named("गुप्ता जी"));
  assert.ok(bare.ok);
  assert.equal(bare.employer.phone, null);
  assert.equal(bare.employer.site, null);
});

test("a name or other name another employer already answers to is name_taken, under normalize", async (t) => {
  const { db, workerId } = await start(t, "ramesh");
  const before = await listEmployers(db, workerId);
  // शर्मा जी also answers to "sharma ji" and "sharma".
  for (const [input, field] of [
    [named("शर्मा जी"), "name"],
    [named("SHARMA"), "name"],
    [named("शर्मा  जी!"), "name"],
    [named("नया", { aliases: ["ok", "Sharma Ji"] }), "aliases"],
  ] as const) {
    assert.deepEqual(await addEmployer(db, workerId, input), { ok: false, problems: [{ code: "name_taken", field }] }, JSON.stringify(input));
  }
  assert.deepEqual(await listEmployers(db, workerId), before);
});

test("editEmployer keeps the employer's own names and refuses another's", async (t) => {
  const { db, workerId } = await start(t, "ramesh");
  const list = await listEmployers(db, workerId);
  const [sharma, gupta] = ["शर्मा जी", "गुप्ता जी"].map((name) => list.find((e) => e.name === name));
  assert.ok(sharma && gupta);
  const kept = await editEmployer(db, workerId, sharma.id, { name: sharma.name, aliases: sharma.aliases, phone: "98765 43210", site: sharma.site });
  assert.ok(kept.ok, JSON.stringify(kept));
  assert.deepEqual(kept.employer, { ...sharma, phone: "98765 43210" });
  assert.deepEqual(await editEmployer(db, workerId, sharma.id, named("गुप्ता जी")), { ok: false, problems: [{ code: "name_taken", field: "name" }] });
  assert.deepEqual(await editEmployer(db, workerId, gupta.id, named("गुप्ता जी", { aliases: ["sharma"] })),
    { ok: false, problems: [{ code: "name_taken", field: "aliases" }] });
  // Fields the sheet sends empty are cleared.
  const cleared = await editEmployer(db, workerId, sharma.id, named("शर्मा जी"));
  assert.ok(cleared.ok);
  assert.deepEqual(cleared.employer, { ...sharma, aliases: [], phone: null, site: null });
});

test("each limit holds at its edge", async (t) => {
  const { db, workerId } = await start(t, "empty");
  const problems = async (input: unknown) => {
    const added = await addEmployer(db, workerId, input);
    return added.ok ? [] : added.problems;
  };
  const bad = (field: string) => [{ code: "bad_input", field }];
  const nameInvalid = [{ code: "name_invalid", field: "name" }];
  assert.deepEqual(await problems(named("क".repeat(60))), []);
  assert.deepEqual(await problems(named("ख".repeat(61))), nameInvalid);
  assert.deepEqual(await problems(named("  ")), nameInvalid);
  assert.deepEqual(await problems(named("!!!")), nameInvalid);
  assert.deepEqual(await problems({ aliases: [] }), nameInvalid);
  assert.deepEqual(await problems(named("दस", { aliases: Array.from({ length: 10 }, (_, i) => `a${i}`) })), []);
  assert.deepEqual(await problems(named("ग्यारह", { aliases: Array.from({ length: 11 }, (_, i) => `b${i}`) })), bad("aliases"));
  assert.deepEqual(await problems(named("लंबा", { aliases: ["c".repeat(61)] })), bad("aliases"));
  assert.deepEqual(await problems(named("खाली", { aliases: [""] })), bad("aliases"));
  assert.deepEqual(await problems(named("फ़ोन", { phone: "1".repeat(20) })), []);
  assert.deepEqual(await problems(named("फ़ोन दो", { phone: "2".repeat(21) })), bad("phone"));
  assert.deepEqual(await problems(named("डैश", { phone: "98765-43210" })), bad("phone"));
  assert.deepEqual(await problems(named("प्लस", { phone: "+ +" })), bad("phone"));
  assert.deepEqual(await problems(named("साइट", { site: "s".repeat(80) })), []);
  assert.deepEqual(await problems(named("साइट दो", { site: "t".repeat(81) })), bad("site"));
  // Text that shows one way and stores another is refused. ZWJ and ZWNJ, which Indian scripts need, are not.
  assert.deepEqual(await problems(named("उलटा\u202Eनाम")), nameInvalid);
  assert.deepEqual(await problems(named("घंटी", { site: "साइट\u0007" })), bad("site"));
  assert.deepEqual(await problems(named("बिना", { aliases: ["x\u2066y"] })), bad("aliases"));
  assert.deepEqual(await problems(named("क्\u200Dष")), []);
  assert.deepEqual(await problems({ ...named("और"), kind: "platform" }), bad("kind"));
  assert.deepEqual(await problems("वर्मा जी"), [{ code: "bad_input" }]);
});

test("a worker has at most 50 employers", async (t) => {
  const { db, workerId } = await start(t, "empty");
  for (let i = 0; i < 50; i += 1) assert.ok((await addEmployer(db, workerId, named(`ठेकेदार ${i}`))).ok);
  assert.deepEqual(await addEmployer(db, workerId, named("इक्यावन")), { ok: false, problems: [{ code: "bad_input" }] });
});

test("another worker's employer can't be changed, and an id that isn't a uuid names none", async (t) => {
  const { db, workerId } = await start(t, "ramesh");
  const other = await seedWorker(db, "empty", now);
  const before = await listEmployers(db, workerId);
  const sharma = before.find((e) => e.name === "शर्मा जी");
  assert.ok(sharma);
  const unknown = { ok: false, problems: [{ code: "employer_unknown" }] };
  assert.deepEqual(await editEmployer(db, other, sharma.id, named("चोरी")), unknown);
  assert.deepEqual(await editEmployer(db, workerId, "not-a-uuid", named("चोरी")), unknown);
  assert.deepEqual(await listEmployers(db, workerId), before);
  assert.deepEqual(await listEmployers(db, other), []);
});

test("a card's new name that an added other name answers to goes to that employer, not a new one", async (t) => {
  const { db, workerId } = await start(t, "empty");
  const added = await addEmployer(db, workerId, named("वर्मा जी", { aliases: ["verma"] }));
  assert.ok(added.ok);
  const card = await preview(db, workerId, { items: [{ kind: "work", employer: { newName: "Verma" }, date: "2026-11-27", rate: 650 }] }, now, "hi");
  assert.ok(card.ok, JSON.stringify(card));
  assert.equal(card.draft.newEmployer, null);
  assert.deepEqual(card.draft.bodies.map((b) => (b.kind === "work" ? b.employerId : null)), [added.employer.id]);
});

test("the employers' order: who owes first, the most first, then the latest day worked for them, newest first", async (t) => {
  const listed = async (as: "ramesh" | "selvi") => {
    const { db, workerId } = await start(t, as);
    const view = await readRecord(db, workerId);
    return orderedBalances(view).map((b) => view.employers.find((e) => e.id === b.employerId)?.name);
  };
  // शर्मा जी owes ₹3,700. Ramesh last worked at विकास जी's house two weeks back, and for गुप्ता जी 17 weeks back.
  assert.deepEqual(await listed("ramesh"), ["शर्मा जी", "विकास जी (घर का काम)", "गुप्ता जी"]);
  // Selvi's Zomato days run to last Saturday, and her Swiggy days stopped a month before.
  assert.deepEqual(await listed("selvi"), ["Zomato", "Swiggy"]);
});
