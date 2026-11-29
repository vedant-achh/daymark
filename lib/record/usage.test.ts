import test from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { seedWorker } from "./seed.ts";
import { mintedFor, recordUse, usedToday } from "./usage.ts";

const use = (workerId: string, conversationId: string, at: Date, device = "d1") =>
  ({ workerId, device, kind: "chat" as const, conversationId, at });

test("a conversation minted for one worker isn't another's", async () => {
  const { db, close } = await freshDb();
  const now = new Date("2026-11-28T10:00:00Z");
  const a = await seedWorker(db, "ramesh", now);
  const b = await seedWorker(db, "selvi", now);
  await recordUse(db, use(a, "conv_1", now));
  assert.equal(await mintedFor(db, a, "conv_1", now), true);
  assert.equal(await mintedFor(db, b, "conv_1", now), false);
  assert.equal(await mintedFor(db, a, "conv_other", now), false);
  await close();
});

test("a mint older than 30 minutes no longer counts", async () => {
  const { db, close } = await freshDb();
  const mint = new Date("2026-11-28T10:00:00Z");
  const a = await seedWorker(db, "ramesh", mint);
  await recordUse(db, use(a, "conv_1", mint));
  assert.equal(await mintedFor(db, a, "conv_1", new Date("2026-11-28T10:29:00Z")), true);
  assert.equal(await mintedFor(db, a, "conv_1", new Date("2026-11-28T10:31:00Z")), false);
  await close();
});

test("today is the IST day, so a mint at 23:59 IST yesterday isn't counted today", async () => {
  const { db, close } = await freshDb();
  const a = await seedWorker(db, "ramesh", new Date("2026-11-28T10:00:00Z"));
  await recordUse(db, use(a, "late", new Date("2026-11-27T18:29:00Z"))); // 23:59 IST on the 27th
  await recordUse(db, use(a, "early", new Date("2026-11-27T18:31:00Z"))); // 00:01 IST on the 28th
  await recordUse(db, use(a, "other", new Date("2026-11-28T05:00:00Z"), "d2"));
  const now = new Date("2026-11-28T10:00:00Z");
  assert.equal(await usedToday(db, {}, now), 2);
  assert.equal(await usedToday(db, { device: "d1" }, now), 1);
  assert.equal(await usedToday(db, { device: "d2" }, now), 1);
  await close();
});
