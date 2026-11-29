import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Db } from "./db/client.ts";
import type { Worker } from "./engine/types.ts";
import { pendingDeletion } from "./record/privacy.ts";
import { getWorker, uuidShape } from "./record/read.ts";
import { cookieSecret } from "./record/settings.ts";

// The browser's worker: `<workerId>.<sig>`, sig the base64url HMAC-SHA256 of the id. Set as is with the value added.
export const WORKER_COOKIE = { name: "dm_w", httpOnly: true, sameSite: "lax", path: "/", maxAge: 365 * 24 * 60 * 60 } as const;

// One secret per process: the stored row never changes. A failed read isn't kept, so the next call tries again.
let secret: Promise<string> | undefined;

async function signature(db: Db, workerId: string): Promise<string> {
  secret ??= cookieSecret(db).catch((err) => {
    secret = undefined;
    throw err;
  });
  return createHmac("sha256", await secret).update(workerId).digest("base64url");
}

export async function workerCookie(db: Db, workerId: string): Promise<string> {
  return `${workerId}.${await signature(db, workerId)}`;
}

// The worker a cookie names, or null when the cookie is malformed, its signature is wrong or the worker is gone.
async function signedWorker(db: Db, value: string): Promise<Worker | null> {
  const [id, sig, ...rest] = value.split(".");
  if (id === undefined || sig === undefined || rest.length > 0 || !uuidShape.test(id)) return null;
  const want = Buffer.from(await signature(db, id));
  const got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const worker = await getWorker(db, id);
  if (!worker) return null;
  // A worker whose 7 day wait has ended is gone as far as this request goes, though the sweep may not have run yet.
  // It is a read, so a page past the date renders as gone without writing (S3).
  const pending = await pendingDeletion(db, worker.id);
  return pending && pending.deleteAfter.getTime() <= Date.now() ? null : worker;
}

// The worker the signed cookie names, or null for a missing, bad or unknown cookie. It never falls back to the demo
// worker. Cached per request, so currentWorker and a page that asks for this share one check.
export const sessionWorker = cache(async (db: Db): Promise<Worker | null> => {
  const value = (await cookies()).get(WORKER_COOKIE.name)?.value;
  return value === undefined ? null : signedWorker(db, value);
});

// The worker this request is for. A missing, bad or unknown cookie gives the ramesh demo worker. Cached per request,
// so the layout and the page share one lookup.
export const currentWorker = cache(async (db: Db): Promise<Worker> => {
  const signed = await sessionWorker(db);
  if (signed) return signed;
  const demo = await getWorker(db, "ramesh");
  if (!demo) throw new Error("currentWorker: the ramesh demo worker is missing");
  return demo;
});
