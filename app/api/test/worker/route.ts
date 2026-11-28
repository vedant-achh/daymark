import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { readJsonObject } from "@/lib/http";
import { seedWorker } from "@/lib/record/seed";
import { WORKER_COOKIE, workerCookie } from "@/lib/session";

// Browser tests start here: a fresh worker made from the seed, with no slug, signed into this browser, so no two tests
// share a record. The production build has no such door.
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
  const as = (await readJsonObject(request))?.as;
  if (as !== "ramesh" && as !== "selvi" && as !== "empty") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const id = await seedWorker(db, as, new Date());
  (await cookies()).set({ ...WORKER_COOKIE, value: await workerCookie(db, id) });
  return Response.json({ id });
}
