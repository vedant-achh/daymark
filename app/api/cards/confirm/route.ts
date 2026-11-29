import { after } from "next/server";
import { deleteConversations } from "@/lib/agent/eleven";
import { getDb } from "@/lib/db/client";
import { answerOf } from "@/lib/engine/answer";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { maybeSweep } from "@/lib/record/privacy";
import { confirm } from "@/lib/record/record";
import { noCard, writer } from "@/lib/session";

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
  const made = await writer(db, body, { now, check: noCard }); // a card is always a worker's own: a copy has none
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  const { worker } = made;
  const { ok, ...rest } = await confirm(db, worker.id, { cardId, hash, answer }, { now });
  // Accounts whose wait has ended go after the response, at most once a minute. Without a key there are no
  // ElevenLabs conversations to reach, so the hook stays out.
  after(() => maybeSweep(db, new Date(), process.env.ELEVENLABS_API_KEY ? { deleteConversations } : undefined)
    .catch(() => console.error("maybeSweep: failed, reason sweep_failed")));
  return Response.json(rest, { status: ok ? 200 : 409 });
}
