import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { entries, restoreCodes, workers } from "../db/schema.ts";
import { asciiDigits } from "../engine/text.ts";
import type { Worker } from "../engine/types.ts";
import { pendingDeletion } from "./privacy.ts";

// The restore code (B24): 16 digits drawn with node:crypto, about 53 bits, shown once as four groups of four. Only the
// HMAC-SHA-256 of the 16 digits is stored, keyed by RESTORE_PEPPER, which lives outside the database. With no pepper
// there are no restore codes: nothing is issued and nothing restores ("not_set_up").

const CODE_DIGITS = 16;

// The pepper, or null when the deployment has none.
export const restorePepper = (): string | null => process.env.RESTORE_PEPPER || null;

const hashOf = (digits: string, pepper: string): string => createHmac("sha256", pepper).update(digits).digest("hex");

// "4821093755126604" as "4821 0937 5512 6604".
const grouped = (digits: string): string => digits.replace(/\d{4}(?=\d)/g, "$& ");

const draw = (): string => Array.from({ length: CODE_DIGITS }, () => randomInt(0, 10)).join("");

// A record of the worker's own. The shared demo has a slug and plan 04's visitor copies have demo set: neither gets a
// code, and neither keeps a phone from taking its own record back.
export const ownRecord = (worker: Pick<Worker, "slug" | "demo">): boolean => worker.slug === null && !worker.demo;

async function isOwnRecord(db: Db, workerId: string): Promise<boolean> {
  const [row] = await db.select({ slug: workers.slug, demo: workers.demo }).from(workers).where(eq(workers.id, workerId));
  return row !== undefined && ownRecord(row);
}

// A new code for the worker. It takes the old one's place in one statement, so the old code stops working at once.
export async function newRestoreCode(db: Db, workerId: string): Promise<{ ok: true; code: string } | { ok: false; reason: "demo" | "not_set_up" }> {
  const pepper = restorePepper();
  if (pepper === null) return { ok: false, reason: "not_set_up" };
  if (!(await isOwnRecord(db, workerId))) return { ok: false, reason: "demo" };
  const digits = draw();
  const hash = hashOf(digits, pepper);
  await db.insert(restoreCodes).values({ workerId, hash })
    .onConflictDoUpdate({ target: restoreCodes.workerId, set: { hash, createdAt: sql`now()` } });
  return { ok: true, code: grouped(digits) };
}

// The 16 Latin digits a typed code holds, with spaces and hyphens taken out and Devanagari, Tamil or any other Indic
// digits read as Latin ones. Null for anything else.
export function restoreCodeDigits(typed: string): string | null {
  const digits = asciiDigits(typed.replace(/[\s-]/g, ""));
  return /^\d{16}$/.test(digits) ? digits : null;
}

async function holdsEntries(db: Db, workerId: string): Promise<boolean> {
  if (!(await isOwnRecord(db, workerId))) return false;
  const [entry] = await db.select({ seq: entries.seq }).from(entries).where(eq(entries.workerId, workerId)).limit(1);
  return entry !== undefined;
}

// Finds the record a code belongs to and swaps the code for a new one, which comes back for the screen to show.
// currentWorkerId is the phone's own worker from its signed cookie, null on a new phone. Daymark never merges two
// records, so a phone whose own record has entries keeps it and nothing moves.
export async function restoreRecord(
  db: Db,
  currentWorkerId: string | null,
  typed: string,
  { now }: { now: Date },
): Promise<{ ok: true; workerId: string; code: string } | { ok: false; reason: "bad_code" | "no_match" | "has_entries" | "not_set_up" }> {
  const pepper = restorePepper();
  if (pepper === null) return { ok: false, reason: "not_set_up" };
  const digits = restoreCodeDigits(typed);
  if (digits === null) return { ok: false, reason: "bad_code" };
  // Asked before the code is looked up, so a phone with entries learns nothing about whether a code is right.
  if (currentWorkerId !== null && (await holdsEntries(db, currentWorkerId))) return { ok: false, reason: "has_entries" };
  const hash = hashOf(digits, pepper);
  const [row] = await db.select({ workerId: restoreCodes.workerId, hash: restoreCodes.hash }).from(restoreCodes)
    .where(eq(restoreCodes.hash, hash));
  // The unique index finds the row; the two 32-byte digests are still compared in constant time.
  if (!row || !timingSafeEqual(Buffer.from(row.hash, "hex"), Buffer.from(hash, "hex"))) return { ok: false, reason: "no_match" };
  // A record past its deletion date reads as gone, as sessionWorker reads it, so its code finds nothing.
  const pending = await pendingDeletion(db, row.workerId);
  if (pending && pending.deleteAfter.getTime() <= now.getTime()) return { ok: false, reason: "no_match" };
  // The swap lands only while the row still holds this hash, so two requests racing with one code can't both win.
  const next = draw();
  // The same transaction bumps the worker's session epoch, so every cookie signed before the restore (the lost phone's)
  // stops working the moment the new code does.
  const moved = await db.transaction(async (tx) => {
    const [swapped] = await tx.update(restoreCodes).set({ hash: hashOf(next, pepper), createdAt: sql`now()` })
      .where(and(eq(restoreCodes.workerId, row.workerId), eq(restoreCodes.hash, hash)))
      .returning({ workerId: restoreCodes.workerId });
    if (swapped) await tx.update(workers).set({ sessionEpoch: sql`${workers.sessionEpoch} + 1` }).where(eq(workers.id, swapped.workerId));
    return swapped;
  });
  return moved ? { ok: true, workerId: moved.workerId, code: grouped(next) } : { ok: false, reason: "no_match" };
}

// Whether a typed code is this worker's own, with nothing swapped: the app lock's way back when its PIN is forgotten.
// "no_code" means there is nothing to check against (no pepper, or the worker has no code), and the lock lets go then.
export async function codeIsMine(db: Db, workerId: string, typed: string): Promise<"yes" | "no" | "bad_code" | "no_code"> {
  const pepper = restorePepper();
  if (pepper === null) return "no_code";
  const [row] = await db.select({ hash: restoreCodes.hash }).from(restoreCodes).where(eq(restoreCodes.workerId, workerId));
  if (!row) return "no_code";
  const digits = restoreCodeDigits(typed);
  if (digits === null) return "bad_code";
  const want = Buffer.from(row.hash, "hex");
  const got = Buffer.from(hashOf(digits, pepper), "hex");
  return want.length === got.length && timingSafeEqual(want, got) ? "yes" : "no";
}

// Whether the worker has a code, which Privacy's row reads to name its button.
export async function hasRestoreCode(db: Db, workerId: string): Promise<boolean> {
  const [row] = await db.select({ workerId: restoreCodes.workerId }).from(restoreCodes).where(eq(restoreCodes.workerId, workerId));
  return row !== undefined;
}
