import { getDb } from "@/lib/db/client";
import { answerOf, checkAnswer } from "@/lib/engine/answer";
import { isSetting } from "@/lib/engine/setting";
import { cardHash, openCard } from "@/lib/engine/signed-card";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { cookieSecret } from "@/lib/record/settings";
import { applySetting } from "@/lib/record/worker-settings";
import { sessionWorker } from "@/lib/session";

// Confirms a signed setting card: the token, then the hash, then the worker's words when there are any, then the save.
// The reply has the card route's shape, with nothing to undo: saving the same value again changes nothing.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const now = new Date();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { cardId, hash } = body;
  const answer = body.answer === undefined ? undefined : answerOf(body.answer);
  if (typeof cardId !== "string" || typeof hash !== "string" || answer === null) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 403 });
  const card = openCard(cardId, worker.id, { now, secret: await cookieSecret(db) });
  if (!card || card.kind !== "setting") return Response.json({ reason: "not_found" }, { status: 409 });
  if (cardHash(card) !== hash) return Response.json({ reason: "stale" }, { status: 409 });
  if (answer) {
    const checked = checkAnswer({ id: cardId, say: card.say, numbers: card.numbers, openedAt: 0 }, answer.call, answer.heard);
    if (!checked.save) return Response.json({ reason: "unclear", why: checked.why }, { status: 409 });
  }
  const { setting, value } = card.payload;
  if (!isSetting(setting) || value === undefined) return Response.json({ reason: "invalid" }, { status: 409 });
  const saved = await applySetting(db, worker.id, setting, value, { now });
  if (!saved.ok) return Response.json({ reason: "invalid" }, { status: 409 });
  return Response.json({ saved: [], undoUntil: null });
}
