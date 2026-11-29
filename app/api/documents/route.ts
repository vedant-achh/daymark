import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeRecordDocument } from "@/lib/record/export";
import { sessionWorker } from "@/lib/session";

// Makes a document from the record as it stands. Only the full record so far; each later kind adds its own branch.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (body?.kind !== "record") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await sessionWorker(db); // the shared demo's documents aren't for a visitor to fill
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const made = await makeRecordDocument(db, worker.id, { now: new Date(), lang: worker.lang });
  return made.ok ? Response.json({ id: made.id }) : Response.json({ reason: made.reason }, { status: 422 });
}
