import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { coworkers, employers } from "../db/schema.ts";
import { asciiDigits } from "../engine/text.ts";
import { isStorable } from "../engine/validate.ts";
import { uuidShape } from "./read.ts";

export const MAX_COWORKERS = 2;
export type Coworker = { id: string; name: string; phone: string | null };
export type CoworkerWhy = "too_many" | "bad_name" | "bad_phone" | "looks_like_id" | "no_employer";

// C0 and C1 controls and the Bidi controls, which make text show one way and read another.
export const HIDDEN = /[\u0000-\u001F\u007F-\u009F؜‎‏‪-‮⁦-⁩]/u;
// A run of 12 or more digits, spaces and hyphens between them allowed: an Aadhaar number, not a name.
export const LONG_RUN = /(?:\d[\s-]?){11}\d/;

// A phone as its 10 digits, with spaces, hyphens and a leading +91 or 0 taken out. Null when it isn't an Indian mobile number.
function tenDigits(raw: string): string | null {
  const bare = asciiDigits(raw).replace(/[\s-]/g, "");
  const digits = bare.replace(/^(?:\+91|0)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Up to two people the worker worked beside, named for one employer so the board can ask them. The employer must be the
// worker's own. A name holding a 12 digit run, or a phone that is not a 10 digit mobile number, stores nothing.
export function addCoworker(db: Db, workerId: string, employerId: string, input: { name: string; phone?: string }):
  Promise<{ ok: true; id: string } | { ok: false; reason: CoworkerWhy }> {
  const refuse = (reason: CoworkerWhy) => ({ ok: false, reason }) as const;
  if (!uuidShape.test(employerId)) return Promise.resolve(refuse("no_employer"));
  const name = typeof input.name === "string" ? input.name.trim().normalize("NFC") : "";
  if (name.length < 1 || name.length > 60 || !isStorable(name) || HIDDEN.test(name)) return Promise.resolve(refuse("bad_name"));
  if (LONG_RUN.test(asciiDigits(name))) return Promise.resolve(refuse("looks_like_id"));
  const given = typeof input.phone === "string" ? input.phone.trim() : "";
  const phone = given === "" ? null : tenDigits(given);
  if (given !== "" && phone === null) return Promise.resolve(refuse("bad_phone"));
  return db.transaction(async (tx) => {
    // Locked, so two taps at once can't make a third.
    const [employer] = await tx.select({ id: employers.id }).from(employers)
      .where(and(eq(employers.id, employerId), eq(employers.workerId, workerId))).for("update");
    if (!employer) return refuse("no_employer");
    const have = await tx.select({ id: coworkers.id }).from(coworkers)
      .where(and(eq(coworkers.employerId, employerId), eq(coworkers.workerId, workerId)));
    if (have.length >= MAX_COWORKERS) return refuse("too_many");
    const [row] = await tx.insert(coworkers).values({ workerId, employerId, name, phone }).returning({ id: coworkers.id });
    if (!row) throw new Error("addCoworker: the insert returned no row");
    return { ok: true, id: row.id } as const;
  });
}

// One employer's co-workers, oldest first.
export function listCoworkers(db: Db, workerId: string, employerId: string): Promise<Coworker[]> {
  return db.select({ id: coworkers.id, name: coworkers.name, phone: coworkers.phone }).from(coworkers)
    .where(and(eq(coworkers.workerId, workerId), eq(coworkers.employerId, employerId)))
    .orderBy(asc(coworkers.createdAt), asc(coworkers.id));
}

// Every employer's co-workers, oldest first, for the Self Declaration's review and document.
export async function coworkersByEmployer(db: Db, workerId: string): Promise<Record<string, Coworker[]>> {
  const rows = await db.select({ id: coworkers.id, employerId: coworkers.employerId, name: coworkers.name, phone: coworkers.phone })
    .from(coworkers).where(eq(coworkers.workerId, workerId)).orderBy(asc(coworkers.createdAt), asc(coworkers.id));
  const by: Record<string, Coworker[]> = {};
  for (const { employerId, ...row } of rows) (by[employerId] ??= []).push(row);
  return by;
}

// A hard delete, scoped by the worker.
export async function removeCoworker(db: Db, workerId: string, id: string): Promise<boolean> {
  if (!uuidShape.test(id)) return false;
  const gone = await db.delete(coworkers).where(and(eq(coworkers.id, id), eq(coworkers.workerId, workerId))).returning({ id: coworkers.id });
  return gone.length > 0;
}
