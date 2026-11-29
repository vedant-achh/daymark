import { desc, eq, lte } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { agentUsage, cards, consents, deletions, entries, workers } from "../db/schema.ts";
import type { Lang } from "../engine/types.ts";
import { NOTICE_VERSION, type NoticeConfig, noticeHash } from "../privacy-notice.ts";

const DELETE_WAIT_MS = 7 * 24 * 60 * 60 * 1000;
const SWEEP_EVERY_MS = 60_000;

async function latestConsent(db: Db, workerId: string): Promise<typeof consents.$inferSelect | undefined> {
  const [row] = await db.select().from(consents).where(eq(consents.workerId, workerId)).orderBy(desc(consents.at)).limit(1);
  return row;
}

// The consent as it stands: the latest row's switch. No row means off.
export async function readConsent(db: Db, workerId: string): Promise<boolean> {
  return (await latestConsent(db, workerId))?.on ?? false;
}

// Whether voice recordings are kept: the latest row's choice, and only while consent is on (B22).
export async function readRecordings(db: Db, workerId: string): Promise<boolean> {
  const row = await latestConsent(db, workerId);
  return row !== undefined && row.on && row.recordings;
}

// Appends a consent change. Turning it on takes a tap on its switch (§9), so words can only turn it off. A change
// made on an old notice is refused when it turns consent on, so what the worker agreed to is the text they saw. Turning
// it off always works.
export async function setConsent(
  db: Db,
  workerId: string,
  input: { on: boolean; recordings?: boolean; how: "tap" | "words"; said?: string; mode: "tap" | "voice" | "chat";
    noticeHash: string; shown: "checked" | "translated" },
  { now, config, lang }: { now: Date; config: NoticeConfig; lang: Lang },
): Promise<{ ok: true } | { ok: false; reason: "notice_changed" | "tap_only" }> {
  if (input.on && input.how !== "tap") return { ok: false, reason: "tap_only" };
  if (input.on && input.noticeHash !== noticeHash(config, lang)) return { ok: false, reason: "notice_changed" };
  const latest = await latestConsent(db, workerId);
  // Rows are told apart by their time, so one made in the same millisecond as the last still comes after it.
  const at = latest && latest.at.getTime() >= now.getTime() ? new Date(latest.at.getTime() + 1) : now;
  await db.insert(consents).values({
    workerId, on: input.on, noticeVersion: NOTICE_VERSION, noticeHash: input.noticeHash, how: input.how,
    // A choice made in words keeps the words (the table's check).
    said: input.how === "words" ? (input.said ?? "") : (input.said ?? null), mode: input.mode,
    recordings: input.recordings ?? latest?.recordings ?? true, shown: input.shown, at,
  });
  return { ok: true };
}

// Starts the 7 day wait. The shared demo (the worker with a slug) is refused. A second start keeps the first date.
export async function startDeletion(
  db: Db,
  workerId: string,
  input: { how: "tap" | "words"; said?: string; mode: "tap" | "voice" | "chat" },
  { now }: { now: Date },
): Promise<{ ok: true; deleteAfter: Date } | { ok: false; reason: "shared_demo" }> {
  const [worker] = await db.select({ slug: workers.slug }).from(workers).where(eq(workers.id, workerId));
  if (worker?.slug) return { ok: false, reason: "shared_demo" };
  await db.insert(deletions).values({
    workerId, requestedAt: now, deleteAfter: new Date(now.getTime() + DELETE_WAIT_MS), how: input.how,
    said: input.how === "words" ? (input.said ?? "") : (input.said ?? null), mode: input.mode,
  }).onConflictDoNothing();
  const pending = await pendingDeletion(db, workerId);
  if (!pending) throw new Error("startDeletion: the deletions row is missing right after its insert");
  return { ok: true, deleteAfter: pending.deleteAfter };
}

export async function stopDeletion(db: Db, workerId: string): Promise<void> {
  await db.delete(deletions).where(eq(deletions.workerId, workerId));
}

export async function pendingDeletion(db: Db, workerId: string): Promise<{ deleteAfter: Date } | null> {
  const [row] = await db.select({ deleteAfter: deletions.deleteAfter }).from(deletions).where(eq(deletions.workerId, workerId));
  return row ?? null;
}

// Each ElevenLabs conversation the worker's entries, cards and minted sessions name, once.
export async function conversationIdsOf(db: Db, workerId: string): Promise<string[]> {
  const [fromEntries, fromCards, fromUsage] = await Promise.all([
    db.selectDistinct({ id: entries.conversationId }).from(entries).where(eq(entries.workerId, workerId)),
    db.selectDistinct({ id: cards.conversationId }).from(cards).where(eq(cards.workerId, workerId)),
    db.selectDistinct({ id: agentUsage.conversationId }).from(agentUsage).where(eq(agentUsage.workerId, workerId)),
  ]);
  const ids = new Set<string>();
  for (const { id } of [...fromEntries, ...fromCards, ...fromUsage]) if (id !== null) ids.add(id);
  return [...ids];
}

type Hooks = { deleteConversations?: (ids: string[]) => Promise<void> };

// Deletes one account. With a hook, its conversations go first, and if that throws the account stays (false) for the
// next try. The worker row's cascade takes the rest. The log holds an id and a reason code only (S11).
export async function purgeWorker(db: Db, workerId: string, hooks: Hooks = {}): Promise<boolean> {
  try {
    const ids = await conversationIdsOf(db, workerId);
    if (ids.length > 0) {
      // No way to reach ElevenLabs (no key at sweep time): postpone, so no transcript is left behind.
      if (!hooks.deleteConversations) {
        console.error(`sweepDeletions: kept ${workerId}, reason key_not_set`);
        return false;
      }
      await hooks.deleteConversations(ids);
    }
  } catch {
    console.error(`sweepDeletions: kept ${workerId}, reason conversations_failed`);
    return false;
  }
  await db.delete(workers).where(eq(workers.id, workerId));
  return true;
}

// Deletes each account whose wait has ended, through purgeWorker.
export async function sweepDeletions(db: Db, now: Date, hooks: Hooks = {}): Promise<{ deleted: number }> {
  const due = await db.select({ workerId: deletions.workerId }).from(deletions).where(lte(deletions.deleteAfter, now));
  let deleted = 0;
  for (const { workerId } of due) if (await purgeWorker(db, workerId, hooks)) deleted += 1;
  return { deleted };
}

const slot = "__daymarkSweptAt";

// A sweep at most once a minute, whichever request asks. The time is kept on globalThis, so every module copy shares it.
export async function maybeSweep(db: Db, now: Date, hooks?: { deleteConversations?: (ids: string[]) => Promise<void> }): Promise<void> {
  const g = globalThis as { [slot]?: number };
  const last = g[slot];
  if (last !== undefined && Math.abs(now.getTime() - last) < SWEEP_EVERY_MS) return;
  g[slot] = now.getTime();
  await sweepDeletions(db, now, hooks);
}
