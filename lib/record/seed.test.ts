import test from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { getWorker, listEmployers } from "./read.ts";
import { seed } from "./seed.ts";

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
