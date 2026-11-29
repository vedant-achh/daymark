import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { deleteConversations } from "./agent/eleven.ts";
import type { Db } from "./db/client.ts";
import { workers } from "./db/schema.ts";
import type { Worker } from "./engine/types.ts";
import { setRoman } from "./i18n.ts";
import { PREFS_COOKIE, parsePrefs } from "./prefs.ts";
import { pendingDeletion } from "./record/privacy.ts";
import { getWorker, getWorkerWithEpoch, listEmployers, readRecord, uuidShape } from "./record/read.ts";
import { cookieSecret } from "./record/settings.ts";
import { copyDemo, demoIdMap, expireVisitors, makeRoom, remapIds } from "./record/visitors.ts";

// The browser's worker: `<workerId>.<epoch>.<sig>`, sig the base64url HMAC-SHA256 of `<workerId>.<epoch>`. A restore bumps
// the worker's epoch, which retires every cookie signed before it. The old `<workerId>.<sig>` form (sig over the id alone)
// still reads as epoch 0. Set as is with the value added.
export const WORKER_COOKIE = { name: "dm_w", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
  maxAge: 365 * 24 * 60 * 60 } as const;

// One secret per process: the stored row never changes. A failed read isn't kept, so the next call tries again.
let secret: Promise<string> | undefined;

async function signature(db: Db, payload: string): Promise<string> {
  secret ??= cookieSecret(db).catch((err) => {
    secret = undefined;
    throw err;
  });
  return createHmac("sha256", await secret).update(payload).digest("base64url");
}

export async function workerCookie(db: Db, workerId: string): Promise<string> {
  const [row] = await db.select({ epoch: workers.sessionEpoch }).from(workers).where(eq(workers.id, workerId));
  const payload = `${workerId}.${row?.epoch ?? 0}`;
  return `${payload}.${await signature(db, payload)}`;
}

// The worker a cookie names, or null when the cookie is malformed, its signature or epoch is wrong or the worker is gone.
async function signedWorker(db: Db, value: string): Promise<Worker | null> {
  const parts = value.split(".");
  if (parts.length !== 2 && parts.length !== 3) return null;
  const id = parts[0] ?? "";
  const epoch = parts.length === 3 ? (parts[1] ?? "") : "0";
  const sig = parts.at(-1) ?? "";
  if (!uuidShape.test(id) || !/^\d{1,9}$/.test(epoch)) return null;
  const want = Buffer.from(await signature(db, parts.length === 3 ? `${id}.${epoch}` : id));
  const got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  // The worker with its epoch, and the wait, in one round trip.
  const [found, pending] = await Promise.all([getWorkerWithEpoch(db, id), pendingOf(db, id)]);
  if (!found || found.epoch !== Number(epoch)) return null;
  // A worker whose 7 day wait has ended is gone as far as this request goes, though the sweep may not have run yet.
  // It is a read, so a page past the date renders as gone without writing (S3).
  return pending && pending.deleteAfter.getTime() <= Date.now() ? null : found.worker;
}

// The worker's pending deletion, read once a request: the session check and the layout's banner share it.
export const pendingOf = cache((db: Db, workerId: string) => pendingDeletion(db, workerId));
// The worker's employers, read once a request: the layout's dock and the page's record share them.
export const employersOf = cache((db: Db, workerId: string) => listEmployers(db, workerId));
// The worker's whole record, read once a request, from the worker `currentWorker` gave.
export const recordOf = cache((db: Db, worker: Worker) => readRecord(db, worker.id, { worker, employers: employersOf(db, worker.id) }));

// The worker the signed cookie names, or null for a missing, bad or unknown cookie. It never falls back to the demo
// worker. Cached per request, so currentWorker and a page that asks for this share one check.
export const sessionWorker = cache(async (db: Db): Promise<Worker | null> => {
  // The agent's and the read-back's routes come through here and never read Roman letters (see setRoman); a page's
  // currentWorker sets it again once this returns.
  setRoman(false);
  const value = (await cookies()).get(WORKER_COOKIE.name)?.value;
  return value === undefined ? null : signedWorker(db, value);
});

// Like sessionWorker, but null for a shared demo worker too (slug set), so a route that writes can't touch it. A visitor's
// own copy has no slug and still counts.
export const ownWorker = cache(async (db: Db): Promise<Worker | null> => {
  const worker = await sessionWorker(db);
  return worker && worker.slug === null ? worker : null;
});

// Drops expired demo copies, then says whether there is room for one more. A real worker's record is never counted or
// purged here: only a copy of a demo is a visitor.
export async function roomForVisitor(db: Db, now: Date): Promise<boolean> {
  const hooks = process.env.ELEVENLABS_API_KEY ? { deleteConversations } : undefined;
  await expireVisitors(db, now, { hooks });
  return (await makeRoom(db, now, { hooks })).ok;
}

// A route's own check of a request that would make a copy, run against the shared demo before anything is copied: null when
// the request is fine, else the refusal to answer with.
export type Refusal = { status: 404 | 422; body: Record<string, unknown> };
export type Check = (shared: Worker, body: Record<string, unknown>) => Promise<Refusal | null>;
// For a write about a card: a copy has no cards, so a visitor with no worker of their own has none to act on.
export const noCard: Check = async () => ({ status: 404, body: { reason: "not_found" } });

type Writer = { ok: true; worker: Worker; body: Record<string, unknown>; copied: boolean }
  | { ok: false; status: 401; reason: "session" } | { ok: false; status: 503; reason: "copies_full" }
  | ({ ok: false; reason: "refused" } & Refusal);

// The worker a write is for, and the body to use. A cookie that is present but bad, or names no worker, is a 401 and is
// cleared. A real worker's own record is used as it is. A demo copy is the visitor's own too, and demo employer ids still
// in the body (a stale tab, the outbox) are mapped to the copy's. No cookie, or a cookie on a shared demo, makes the
// visitor a copy of that demo (Ramesh when there's no cookie) after `check` has passed the request against the demo, so a
// request that can't succeed makes nothing; the cookie then points at the copy and the body's ids are mapped to it.
// Reads never come here, so a visit alone makes nothing (B18).
export async function writer(db: Db, body: Record<string, unknown>, { now, check }: { now: Date; check?: Check }): Promise<Writer> {
  const jar = await cookies();
  const hasCookie = jar.get(WORKER_COOKIE.name) !== undefined;
  const signed = hasCookie ? await sessionWorker(db) : null;
  if (hasCookie && !signed) {
    jar.set({ ...WORKER_COOKIE, value: "", maxAge: 0 });
    return { ok: false, status: 401, reason: "session" };
  }
  if (signed && signed.slug === null) {
    const idMap = signed.demo ? await demoIdMap(db, signed.id, body) : new Map<string, string>();
    return { ok: true, worker: signed, body: idMap.size > 0 ? remapIds(body, idMap) : body, copied: false };
  }

  const shared = signed ?? await getWorker(db, "ramesh");
  if (!shared) throw new Error("writer: the ramesh demo worker is missing");
  const refusal = await check?.(shared, body);
  if (refusal) return { ok: false, reason: "refused", ...refusal };
  if (!(await roomForVisitor(db, now))) return { ok: false, status: 503, reason: "copies_full" };
  const { workerId, idMap } = await copyDemo(db, shared.id, { now });
  const worker = await getWorker(db, workerId);
  if (!worker) throw new Error(`writer: the copy ${workerId} is missing right after it was made`);
  jar.set({ ...WORKER_COOKIE, value: await workerCookie(db, workerId) });
  return { ok: true, worker, body: remapIds(body, idMap), copied: true };
}

// The worker this request is for. A missing, bad or unknown cookie gives the ramesh demo worker. Cached per request,
// so the layout and the page share one lookup.
const loadWorker = cache(async (db: Db): Promise<Worker> => {
  const signed = await sessionWorker(db);
  if (signed) return signed;
  const demo = await getWorker(db, "ramesh");
  if (!demo) throw new Error("currentWorker: the ramesh demo worker is missing");
  return demo;
});

// The lookup is cached; setting the script is not, so each caller sets it right before it renders. Hindi in Roman letters
// is the reader's choice (the dm_p cookie) and applies to Hindi only.
export async function currentWorker(db: Db): Promise<Worker> {
  const worker = await loadWorker(db);
  const prefs = parsePrefs((await cookies()).get(PREFS_COOKIE.name)?.value);
  setRoman(worker.lang === "hi" && prefs.roman);
  return worker;
}
