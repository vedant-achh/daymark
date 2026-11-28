import { getDb } from "@/lib/db/client";
import { answerOf } from "@/lib/engine/answer";
import { readJsonObject } from "@/lib/http";
import { confirm } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

export async function POST(request: Request) {
  const now = new Date();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { cardId, hash } = body;
  const answer = body.answer === undefined ? undefined : answerOf(body.answer);
  if (typeof cardId !== "string" || typeof hash !== "string" || answer === null) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await currentWorker(db);
  const { ok, ...rest } = await confirm(db, worker.id, { cardId, hash, answer }, { now });
  return Response.json(rest, { status: ok ? 200 : 409 });
}
