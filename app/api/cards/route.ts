import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db/client";
import { isStorable, metaProblems } from "@/lib/engine/validate";
import { languageOf } from "@/lib/engine/languages";
import { readJsonObject, sameOrigin } from "@/lib/http";
import type { Lang, Worker } from "@/lib/engine/types";
import { uuidShape } from "@/lib/record/read";
import { make, preview } from "@/lib/record/record";
import { mintedFor } from "@/lib/record/usage";
import { writer } from "@/lib/session";

// Text Postgres can store, or no value at all.
const isOptionalText = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && isStorable(value));

const isLang = (value: unknown): value is Lang => typeof value === "string" && languageOf(value) !== null;

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const now = new Date();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { conversationId, transcript, replaces, lang, clientKey } = body;
  if (!isOptionalText(conversationId) || !isOptionalText(transcript)
    || (replaces !== undefined && typeof replaces !== "string") || (lang !== undefined && !isLang(lang))
    || (clientKey !== undefined && (typeof clientKey !== "string" || !uuidShape.test(clientKey)))) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  // The agent's conversation id and transcript are capped before anything reads the record.
  const problems = metaProblems(conversationId, transcript);
  if (problems.length > 0) return Response.json({ problems }, { status: 422 });
  const db = await getDb();
  // Input the demo's own record would refuse makes no copy (a copy is the demo's record, ids and all).
  const check = async (shared: Worker) => {
    const seen = await preview(db, shared.id, { items: body.items }, now, (lang as Lang | undefined) ?? shared.lang);
    return seen.ok ? null : { status: 422, body: { problems: seen.problems } } as const;
  };
  const made = await writer(db, body, { now, check });
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  const { worker } = made;
  // The server sets the provenance (S5): a card is the agent's only when this worker minted the conversation. A transcript
  // is a claim, kept only with a conversation that passes.
  const fromAgent = conversationId !== undefined && await mintedFor(db, worker.id, conversationId, now);
  if ((conversationId !== undefined || transcript !== undefined) && !fromAgent) {
    return Response.json({ reason: "conversation_id_invalid" }, { status: 422 });
  }
  const cardLang = (lang as Lang | undefined) ?? worker.lang;
  // The card's own input goes to the record as it came, and the record says what's wrong with it.
  // The items are read again from the writer's body, which has the employer ids of the visitor's copy.
  const own = { items: made.body.items };
  const { ok, ...rest } = request.nextUrl.searchParams.get("preview") === "1"
    ? await preview(db, worker.id, own, now, cardLang)
    : await make(db, worker.id, own, { now, source: fromAgent ? "agent" : "hand", lang: cardLang, conversationId, transcript, replaces, clientKey });
  // A card that replaced one saved meanwhile is the server's answer (409); input the record refuses is the worker's (422).
  return Response.json(rest, { status: ok ? 200 : "reason" in rest ? 409 : 422 });
}

