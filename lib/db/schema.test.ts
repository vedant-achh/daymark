import test, { after } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { Draft } from "../engine/validate.ts";
import { freshDb } from "./testing.ts";
import { cards, clips, coworkers, consents, employers, entries, restoreCodes, workers } from "./schema.ts";

const { db, close } = await freshDb();
after(close);

// The jsonb column is never read here, so an empty draft stands in.
const draft = {} as Draft;
// A restore hash is unique, so each test takes its own.
let n = 0;
const hash = (): string => (++n).toString(16).padStart(64, "0");
const HEX = "a".repeat(64);
const HEX2 = "b".repeat(64);
const at = new Date("2026-11-28T13:00:00Z");

async function worker(): Promise<string> {
  const [w] = await db.insert(workers)
    .values({ name: "टेस्ट", lang: "hi", pack: "construction", state: "Delhi", city: "Delhi" }).returning({ id: workers.id });
  if (!w) throw new Error("no worker");
  return w.id;
}

async function employer(workerId: string, name: string): Promise<string> {
  const [e] = await db.insert(employers).values({ workerId, name, kind: "other" }).returning({ id: employers.id });
  if (!e) throw new Error("no employer");
  return e.id;
}

async function card(workerId: string, clientKey?: string): Promise<string> {
  const [c] = await db.insert(cards).values({
    workerId, status: "open", draft, text: "t", say: "s", hash: "h", verb: "write",
    numbers: [], source: "hand", lang: "hi", clientKey,
  }).returning({ id: cards.id });
  if (!c) throw new Error("no card");
  return c.id;
}

const clipOf = (workerId: string, cardId: string, over: Partial<typeof clips.$inferInsert> = {}) =>
  ({ workerId, cardId, sha256: HEX, mime: "audio/webm", ms: 1500, bytes: new Uint8Array([1, 2, 3, 250]), ...over });

const refused = (p: PromiseLike<unknown>) => assert.rejects(Promise.resolve(p));

test("a clip's bytes, sha256, mime and ms come back as saved, and the bytes are a Uint8Array", async () => {
  const w = await worker();
  const c = await card(w);
  await db.insert(clips).values(clipOf(w, c));
  const [row] = await db.select().from(clips).where(eq(clips.cardId, c));
  assert.ok(row?.bytes instanceof Uint8Array);
  assert.deepEqual([...row.bytes], [1, 2, 3, 250]);
  assert.equal(row.sha256, HEX);
  assert.equal(row.mime, "audio/webm");
  assert.equal(row.ms, 1500);
});

test("a second clip for the same card is refused", async () => {
  const w = await worker();
  const c = await card(w);
  await db.insert(clips).values(clipOf(w, c));
  await refused(db.insert(clips).values(clipOf(w, c)));
});

test("deleting a card deletes its clip", async () => {
  const w = await worker();
  const c = await card(w);
  await db.insert(clips).values(clipOf(w, c));
  await db.delete(cards).where(eq(cards.id, c));
  assert.deepEqual(await db.select().from(clips).where(eq(clips.workerId, w)), []);
});

const entryOf = (workerId: string, clipSha256?: string): typeof entries.$inferInsert => ({
  workerId, seq: 1, kind: "removal", body: { kind: "removal", of: 1, reason: "r" }, source: "hand" as const, receivedAt: at, confirmedAt: at,
  lateByDays: 0, prevHash: "p", hash: "h", canonical: "c", clipSha256,
});

test("an entry saved with a clip_sha256 keeps it after its clip row is deleted", async () => {
  const w = await worker();
  const c = await card(w);
  await db.insert(clips).values(clipOf(w, c));
  await db.insert(entries).values(entryOf(w, HEX));
  await db.delete(clips).where(eq(clips.cardId, c));
  const [e] = await db.select().from(entries).where(eq(entries.workerId, w));
  assert.equal(e?.clipSha256, HEX);
});

test("the append-only trigger refuses an update to an entry's clip_sha256", async () => {
  const w = await worker();
  await db.insert(entries).values(entryOf(w));
  await refused(db.update(entries).set({ clipSha256: HEX }).where(eq(entries.workerId, w)));
});

test("a consent row saved without recordings reads back recordings: true", async () => {
  const w = await worker();
  await db.insert(consents).values({ workerId: w, on: true, noticeVersion: "1", noticeHash: "h", how: "tap", mode: "tap", shown: "checked", at });
  const [row] = await db.select().from(consents).where(eq(consents.workerId, w));
  assert.equal(row?.recordings, true);
});

test("two workers can't store the same restore hash, and one worker can't have two codes", async () => {
  const [a, b] = [await worker(), await worker()];
  await db.insert(restoreCodes).values({ workerId: a, hash: HEX });
  await refused(db.insert(restoreCodes).values({ workerId: b, hash: HEX }));
  await refused(db.insert(restoreCodes).values({ workerId: a, hash: HEX2 }));
});

test("deleting an employer deletes its co-workers", async () => {
  const w = await worker();
  const e = await employer(w, "शर्मा जी");
  await db.insert(coworkers).values({ workerId: w, employerId: e, name: "राजू" });
  await db.delete(employers).where(eq(employers.id, e));
  assert.deepEqual(await db.select().from(coworkers).where(eq(coworkers.workerId, w)), []);
});

test("deleting a worker deletes their clips, restore code and co-workers", async () => {
  const w = await worker();
  const c = await card(w);
  const e = await employer(w, "गुप्ता जी");
  await db.insert(clips).values(clipOf(w, c));
  await db.insert(restoreCodes).values({ workerId: w, hash: hash() });
  await db.insert(coworkers).values({ workerId: w, employerId: e, name: "राजू", phone: "9999999999" });
  await db.delete(workers).where(eq(workers.id, w));
  assert.deepEqual(await db.select().from(clips).where(eq(clips.workerId, w)), []);
  assert.deepEqual(await db.select().from(restoreCodes).where(eq(restoreCodes.workerId, w)), []);
  assert.deepEqual(await db.select().from(coworkers).where(eq(coworkers.workerId, w)), []);
});

test("one worker's two cards can't share a client_key, two workers' cards can, and cards without one don't clash", async () => {
  const [a, b] = [await worker(), await worker()];
  await card(a, "k1");
  await card(b, "k1");
  await card(a);
  await card(a);
  await refused(card(a, "k1"));
  const keyed = await db.select().from(cards).where(and(eq(cards.workerId, a), eq(cards.clientKey, "k1")));
  assert.equal(keyed.length, 1);
});

test("the checks refuse a 30001 ms clip, a 131073 byte clip, a bad clip sha256, a bad entry clip_sha256 and a bad restore hash", async () => {
  const w = await worker();
  const c1 = await card(w), c2 = await card(w), c3 = await card(w), c4 = await card(w);
  await refused(db.insert(clips).values(clipOf(w, c1, { ms: 30001 })));
  await refused(db.insert(clips).values(clipOf(w, c2, { bytes: new Uint8Array(131073) })));
  await refused(db.insert(clips).values(clipOf(w, c3, { sha256: "abc" })));
  await refused(db.insert(entries).values(entryOf(w, "abc")));
  await refused(db.insert(restoreCodes).values({ workerId: w, hash: "abc" }));
  // The edges are allowed.
  await db.insert(clips).values(clipOf(w, c4, { ms: 30000, bytes: new Uint8Array(131072) }));
});
