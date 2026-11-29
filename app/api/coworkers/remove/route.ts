import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { removeCoworker } from "@/lib/record/coworkers";
import { ownWorker } from "@/lib/session";

// Takes a co-worker off the worker's own list. The shared demo's list isn't for a visitor to change.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body || typeof body.id !== "string") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await ownWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  return (await removeCoworker(db, worker.id, body.id)) ? Response.json({}) : Response.json({ reason: "not_found" }, { status: 404 });
}
