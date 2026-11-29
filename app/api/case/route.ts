import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeCaseSummary } from "@/lib/record/case";
import { uuidShape } from "@/lib/record/read";
import { ownWorker } from "@/lib/session";

// Makes the case summary for one employer and answers its id.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const employerId = body?.employerId;
  if (typeof employerId !== "string" || !uuidShape.test(employerId)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await ownWorker(db); // the shared demo's documents aren't for a visitor to fill
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const made = await makeCaseSummary(db, worker.id, employerId, { now: new Date(), lang: worker.lang });
  if (made.ok) return Response.json({ id: made.id });
  return Response.json({ reason: made.reason }, { status: made.reason === "not_found" ? 404 : 422 });
}
