import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { workers } from "@/lib/db/schema";
import type { PackId } from "@/lib/engine/types";
import { readJsonObject } from "@/lib/http";
import { seedWorker } from "@/lib/record/seed";
import { WORKER_COOKIE, workerCookie } from "@/lib/session";

// The states a test can move its worker to, for the board packs.
const STATES = ["DL", "BR", "MH", "KA", "UP", "TN"];

// Browser tests start here: a fresh worker made from the seed, with no slug, signed into this browser, so no two tests
// share a record. The production build has no such door.
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
  const body = await readJsonObject(request);
  const as = body?.as;
  const state = body?.state;
  if (as !== "ramesh" && as !== "selvi" && as !== "empty") return Response.json({ reason: "bad_request" }, { status: 400 });
  if (state !== undefined && !(typeof state === "string" && STATES.includes(state))) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const id = await seedWorker(db, as, new Date());
  // A pack the app doesn't have fails the root layout, which is how a test reaches the global error screen.
  if (body?.pack === "missing") await db.update(workers).set({ pack: "missing" as PackId }).where(eq(workers.id, id));
  if (typeof state === "string") await db.update(workers).set({ state }).where(eq(workers.id, id));
  (await cookies()).set({ ...WORKER_COOKIE, value: await workerCookie(db, id) });
  return Response.json({ id });
}
