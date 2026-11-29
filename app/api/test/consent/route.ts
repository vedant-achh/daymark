import { getDb } from "@/lib/db/client";
import { sameOrigin, readJsonObject } from "@/lib/http";
import { grantTestConsent } from "@/lib/record/test-consent";
import { sessionWorker } from "@/lib/session";

// Turns consent on for the signed-in worker, for the voice and chat checks until plan 03's switch exists (S14, then S1).
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.DAYMARK_TEST_ROUTES !== "1") return new Response(null, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  if (!(await readJsonObject(request))) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "session" }, { status: 401 });
  await grantTestConsent(db, worker.id, new Date());
  return Response.json({ on: true });
}
