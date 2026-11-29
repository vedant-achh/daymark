import { randomUUID } from "node:crypto";
import { and, count, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { cards, employers, entries, packAnswers, workers } from "../db/schema.ts";
import { sha256Hex } from "../engine/hash.ts";
import type { Worker } from "../engine/types.ts";
import { purgeWorker } from "./privacy.ts";
import { entryCanonical, FIRST_PREV_HASH } from "./read.ts";

export const VISITORS_MAX = 200;
export const VISITOR_TTL_MS = 24 * 60 * 60 * 1000;
export const IDLE_BEFORE_EVICT_MS = 10 * 60 * 1000;
const EXPIRE_BATCH = 20;

type Hooks = { deleteConversations?: (ids: string[]) => Promise<void> };

// A visitor is a copy of a shared demo: no slug, demo set. A worker made through /api/start has demo false, so it is a
// real worker's record and nothing here purges, expires or counts it.
export const isVisitor = (w: Pick<Worker, "slug" | "demo">): boolean => w.slug === null && w.demo;

const visitorWhere = () => and(isNull(workers.slug), eq(workers.demo, true));

const UUID_ANYWHERE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const swapIds = (text: string, idMap: Map<string, string>) => text.replace(UUID_ANYWHERE, (id) => idMap.get(id.toLowerCase()) ?? id);

// The value with every id that is a key of idMap replaced, deep, in strings and in object keys. An id inside a longer
// string goes too, which is what a pack answer needs: its key is `employerAddress:<id>` and its signer `employer:<id>,<id>`.
export function remapIds<T>(value: T, idMap: Map<string, string>): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return swapIds(v, idMap);
    if (Array.isArray(v)) return v.map(walk);
    if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [swapIds(k, idMap), walk(x)]));
    return v;
  };
  return walk(value) as T;
}

// For a request from a visitor who already has a copy: the shared demo's employer ids found in the body, each mapped to the
// copy's employer at the same place in the order. A stale tab, the offline outbox or a second edit on the demo's page
// still carries the demo's ids, and this finds the visitor's own.
export async function demoIdMap(db: Db, copyId: string, body: unknown): Promise<Map<string, string>> {
  const found = [...new Set(JSON.stringify(body).match(UUID_ANYWHERE)?.map((id) => id.toLowerCase()))];
  if (found.length === 0) return new Map();
  const [theirs, ownRows] = await Promise.all([
    db.select({ id: employers.id, workerId: employers.workerId }).from(employers)
      .innerJoin(workers, eq(workers.id, employers.workerId)).where(and(isNotNull(workers.slug), inArray(employers.id, found))),
    db.select({ id: employers.id }).from(employers).where(eq(employers.workerId, copyId)).orderBy(employers.createdAt, employers.id),
  ]);
  const mine = ownRows.map((e) => e.id);
  const idMap = new Map<string, string>();
  // Each demo the body names is read at once, not one after another.
  const orders = await Promise.all([...new Set(theirs.map((e) => e.workerId))].map((demoId) =>
    db.select({ id: employers.id }).from(employers).where(eq(employers.workerId, demoId)).orderBy(employers.createdAt, employers.id)));
  for (const order of orders) {
    order.forEach((e, i) => {
      const own = mine[i];
      if (own !== undefined && theirs.some((t) => t.id === e.id)) idMap.set(e.id, own);
    });
  }
  return idMap;
}

// A copy of a shared demo's record under new ids, in one transaction: the worker (no slug, demo), the employers, every
// entry with the chain rebuilt from zeros, and the pack answers. Cards, documents, consents and deletions stay behind.
export async function copyDemo(db: Db, sharedId: string, { now }: { now: Date }):
  Promise<{ workerId: string; idMap: Map<string, string> }> {
  return db.transaction(async (tx) => {
    const [src] = await tx.select().from(workers).where(eq(workers.id, sharedId));
    if (!src) throw new Error(`copyDemo: no worker ${sharedId}`);
    const { id: _id, slug: _slug, sessionEpoch: _epoch, ...fields } = src;
    const [made] = await tx.insert(workers).values({ ...fields, slug: null, demo: true, createdAt: now }).returning({ id: workers.id });
    if (!made) throw new Error("copyDemo: the worker insert returned no row");
    const workerId = made.id;

    // Employers keep their order: the list sorts by createdAt then id, and new ids are random, so each gets its own millisecond.
    const sourceEmployers = await tx.select().from(employers).where(eq(employers.workerId, sharedId)).orderBy(employers.createdAt, employers.id);
    const idMap = new Map(sourceEmployers.map((e) => [e.id, randomUUID()]));
    if (sourceEmployers.length > 0) {
      await tx.insert(employers).values(sourceEmployers.map(({ id, createdAt, ...e }, i) =>
        ({ ...e, id: idMap.get(id) ?? id, workerId, createdAt: new Date(createdAt.getTime() + i) })));
    }

    const rows = await tx.select().from(entries).where(eq(entries.workerId, sharedId)).orderBy(entries.seq);
    let prevHash = FIRST_PREV_HASH;
    const copied: Array<typeof entries.$inferInsert> = rows.map((row) => {
      const entry = { seq: row.seq, body: remapIds(row.body, idMap), cardId: null, source: row.source, conversationId: row.conversationId,
        transcript: row.transcript, receivedAt: row.receivedAt.toISOString(), confirmedAt: row.confirmedAt.toISOString(),
        lateByDays: row.lateByDays, prevHash };
      const canonical = entryCanonical(workerId, entry);
      const hash = sha256Hex(canonical);
      prevHash = hash;
      return { ...entry, workerId, kind: row.kind, workDate: row.workDate, receivedAt: row.receivedAt, confirmedAt: row.confirmedAt,
        hash, canonical };
    });
    if (copied.length > 0) await tx.insert(entries).values(copied);

    const answers = await tx.select().from(packAnswers).where(eq(packAnswers.workerId, sharedId));
    // The signer is `employer:<id>,<id>` and an address is keyed `employerAddress:<id>`, so the copy's answers get its ids.
    if (answers.length > 0) await tx.insert(packAnswers).values(answers.map((a) => ({ ...a, field: remapIds(a.field, idMap), value: remapIds(a.value, idMap), workerId })));
    return { workerId, idMap };
  });
}

// Purges up to 20 demo copies made 24 hours ago or more, through the account delete's own function.
export async function expireVisitors(db: Db, now: Date, { hooks }: { hooks?: Hooks }): Promise<number> {
  const old = await db.select({ id: workers.id }).from(workers)
    .where(and(visitorWhere(), lte(workers.createdAt, new Date(now.getTime() - VISITOR_TTL_MS)))).limit(EXPIRE_BATCH);
  let purged = 0;
  for (const { id } of old) if (await purgeWorker(db, id, hooks)) purged += 1;
  return purged;
}

// Under the cap there is room. At it, the demo copy idle longest goes, if idle 10 minutes or more; else the copies are full.
// ponytail: two requests can both pass the count, so the cap can be passed by a few. A lock if that ever matters.
export async function makeRoom(db: Db, now: Date, { hooks }: { hooks?: Hooks }):
  Promise<{ ok: true } | { ok: false; reason: "copies_full" }> {
  const [total] = await db.select({ n: count() }).from(workers).where(visitorWhere());
  if ((total?.n ?? 0) < VISITORS_MAX) return { ok: true };
  // Last activity: the newest of the worker's createdAt and its cards' createdAt and decidedAt.
  const last = sql`greatest(${workers.createdAt}, max(${cards.createdAt}), max(${cards.decidedAt}))`;
  const cutoff = new Date(now.getTime() - IDLE_BEFORE_EVICT_MS).toISOString();
  const [idlest] = await db.select({ id: workers.id }).from(workers).leftJoin(cards, eq(cards.workerId, workers.id))
    .where(visitorWhere()).groupBy(workers.id).having(sql`${last} <= ${cutoff}::timestamptz`).orderBy(last).limit(1);
  if (idlest && await purgeWorker(db, idlest.id, hooks)) return { ok: true };
  return { ok: false, reason: "copies_full" };
}
