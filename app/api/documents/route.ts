import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeRecordDocument } from "@/lib/record/export";
import { writer } from "@/lib/session";

// Makes a document from the record as it stands. Only the full record so far; each later kind adds its own branch.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (body?.kind !== "record") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const now = new Date();
  // A visitor on a shared demo gets their own copy first, so the document is theirs.
  const own = await writer(db, body, { now });
  if (!own.ok) return Response.json("body" in own ? own.body : { reason: own.reason }, { status: own.status });
  const made = await makeRecordDocument(db, own.worker.id, { now, lang: own.worker.lang });
  return made.ok ? Response.json({ id: made.id }) : Response.json({ reason: made.reason }, { status: 422 });
}
