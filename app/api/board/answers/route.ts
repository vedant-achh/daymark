import { getDb } from "@/lib/db/client";
import { isPlainObject } from "@/lib/engine/validate";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { setPackAnswers } from "@/lib/record/pack-answers";
import { currentWorker } from "@/lib/session";

// Saves the board pack's answers, all or nothing. They're profile data, so the sheet's save button is the yes.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body || !isPlainObject(body.answers)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const saved = await setPackAnswers(db, worker.id, body.answers, { now: new Date() });
  return saved.ok ? Response.json({ next: saved.next }) : Response.json({ reason: "bad_answer", problems: saved.problems }, { status: 422 });
}
