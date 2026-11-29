import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeHisaab } from "@/lib/record/hisaab";
import { uuidShape } from "@/lib/record/read";
import { sessionWorker } from "@/lib/session";

// Makes the weekly hisaab for one employer and answers its id and share text. The week is the last full one.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const employerId = body?.employerId;
  if (typeof employerId !== "string" || !uuidShape.test(employerId)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await sessionWorker(db); // the shared demo's documents aren't for a visitor to fill
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const made = await makeHisaab(db, worker.id, employerId, { now: new Date(), lang: worker.lang });
  if (made.ok) return Response.json({ id: made.id, share: made.share });
  return Response.json({ reason: made.reason }, { status: made.reason === "no_employer" ? 404 : 422 });
}
