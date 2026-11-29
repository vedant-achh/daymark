import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { restoreRecord } from "@/lib/record/restore";
import { WORKER_COOKIE, workerCookie, sessionWorker } from "@/lib/session";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_TYPED = 40;

// Brings a record back to this phone with its restore code (B24) and answers with the code that replaces it. The code
// travels only in these bodies, and nothing here logs one. Brute force is the firewall's to stop: a Vercel rule on this
// path keyed by IP, which the controller adds with the live link.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403, headers: NO_STORE });
  const code = (await readJsonObject(request))?.code;
  if (typeof code !== "string" || code.length > MAX_TYPED) {
    return Response.json({ reason: "bad_request" }, { status: 400, headers: NO_STORE });
  }
  const db = await getDb();
  // The phone's own worker, null on a new phone. currentWorker would give the demo Ramesh, whose entries refuse every restore.
  const current = await sessionWorker(db);
  const restored = await restoreRecord(db, current?.id ?? null, code, { now: new Date() });
  if (!restored.ok) {
    return Response.json({ reason: restored.reason }, { status: restored.reason === "not_set_up" ? 503 : 422, headers: NO_STORE });
  }
  (await cookies()).set({ ...WORKER_COOKIE, value: await workerCookie(db, restored.workerId) });
  return Response.json({ code: restored.code }, { headers: NO_STORE });
}
