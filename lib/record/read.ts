import { and, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { cards, employers, entries, workers } from "../db/schema.ts";
import { sha256Hex } from "../engine/hash.ts";
import { canonical } from "../engine/text.ts";
import type { Employer, Entry, RecordView, Worker } from "../engine/types.ts";
import type { Card } from "./record.ts";

export const uuidShape = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getWorker(db: Db, idOrSlug: string): Promise<Worker | null> {
  const by = uuidShape.test(idOrSlug) ? eq(workers.id, idOrSlug) : eq(workers.slug, idOrSlug);
  const [row] = await db.select().from(workers).where(by);
  if (!row) return null;
  const { createdAt: _, sessionEpoch: _epoch, ...worker } = row;
  return worker;
}

// In the order they were added. Employers added together tie on that, so their ids order them: a rename then can't
// move one, and each keeps the tint its place gives it.
export async function listEmployers(db: Db, workerId: string): Promise<Employer[]> {
  const rows = await db.select().from(employers).where(eq(employers.workerId, workerId)).orderBy(employers.createdAt, employers.id);
  return rows.map(({ id, name, aliases, phone, site, kind }) => ({ id, name, aliases, phone, site, kind }));
}

export function cardOf(row: typeof cards.$inferSelect): Card {
  const { id, status, text, say, lang, hash, verb, numbers, draft, source, createdAt, decidedAt } = row;
  return { id, status, text, say, lang, hash, verb, numbers, draft, source, createdAt: createdAt.toISOString(), decidedAt: decidedAt?.toISOString() ?? null };
}

function entryOf(row: typeof entries.$inferSelect): Entry {
  const { seq, body, cardId, source, conversationId, transcript, receivedAt, confirmedAt, lateByDays, prevHash, hash } = row;
  return { seq, body, cardId, source, conversationId, transcript, receivedAt: receivedAt.toISOString(),
    confirmedAt: confirmedAt.toISOString(), lateByDays, prevHash, hash };
}

// The prevHash of a worker's first entry.
export const FIRST_PREV_HASH = "0".repeat(64);

// The string an entry's hash is taken over: the fixed key list, each key present (null when empty), times as ISO strings.
export function entryCanonical(workerId: string, e: Omit<Entry, "hash">): string {
  const { body, cardId, confirmedAt, conversationId, lateByDays, prevHash, receivedAt, seq, source, transcript } = e;
  return canonical({ body, cardId, confirmedAt, conversationId, lateByDays, prevHash, receivedAt, seq, source, transcript, workerId });
}

export async function readRecord(db: Db, workerId: string): Promise<RecordView & { openCards: Card[] }> {
  const worker = await getWorker(db, workerId);
  if (!worker) throw new Error(`readRecord: no worker ${workerId}`);
  const rows = await db.select().from(entries).where(eq(entries.workerId, worker.id)).orderBy(entries.seq);
  const open = await db.select().from(cards).where(and(eq(cards.workerId, worker.id), eq(cards.status, "open"))).orderBy(cards.createdAt);
  return { worker, employers: await listEmployers(db, worker.id), entries: rows.map(entryOf), openCards: open.map(cardOf) };
}

export async function verifyChain(db: Db, workerId: string): Promise<{ ok: true; count: number } | { ok: false; seq: number }> {
  const rows = await db.select().from(entries).where(eq(entries.workerId, workerId)).orderBy(entries.seq);
  let prevHash = FIRST_PREV_HASH;
  for (const row of rows) {
    const { hash, ...entry } = entryOf(row);
    const rebuilt = entryCanonical(row.workerId, entry); // the id as stored, however the caller spelled it
    if (row.prevHash !== prevHash || rebuilt !== row.canonical || sha256Hex(rebuilt) !== hash) return { ok: false, seq: row.seq };
    prevHash = hash;
  }
  return { ok: true, count: rows.length };
}
