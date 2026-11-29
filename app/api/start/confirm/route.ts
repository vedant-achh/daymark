import { getDb } from "@/lib/db/client";
import { answerOf } from "@/lib/engine/answer";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { confirmFirstRun } from "@/lib/record/first-run";
import { sessionWorker } from "@/lib/session";

// A yes to the profile card of a first run by voice. The reply has the settings confirm route's shape, with nothing to undo.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { cardId, hash } = body;
  const answer = body.answer === undefined ? undefined : answerOf(body.answer);
  if (typeof cardId !== "string" || typeof hash !== "string" || answer === null) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const saved = await confirmFirstRun(db, worker, { cardId, hash, ...(answer ? { answer } : {}) }, { now: new Date() });
  if (!saved.ok) return Response.json({ reason: saved.reason, ...(saved.why ? { why: saved.why } : {}) }, { status: 409 });
  return Response.json({ saved: [], undoUntil: null });
}
