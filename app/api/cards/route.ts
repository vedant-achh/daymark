import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db/client";
import { isStorable, metaProblems } from "@/lib/engine/validate";
import { readJsonObject } from "@/lib/http";
import { make, preview } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

// Text Postgres can store, or no value at all.
const isOptionalText = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && isStorable(value));

export async function POST(request: NextRequest) {
  const now = new Date();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { items, source = "hand", conversationId, transcript, replaces } = body;
  if ((source !== "hand" && source !== "agent") || !isOptionalText(conversationId) || !isOptionalText(transcript)
    || (replaces !== undefined && typeof replaces !== "string")) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  // The agent's conversation id and transcript are capped before anything reads the record.
  const problems = metaProblems(conversationId, transcript);
  if (problems.length > 0) return Response.json({ problems }, { status: 422 });
  const db = await getDb();
  const worker = await currentWorker(db);
  // The card's own input goes to the record as it came, and the record says what's wrong with it.
  const { ok, ...rest } = request.nextUrl.searchParams.get("preview") === "1"
    ? await preview(db, worker.id, { items }, now, worker.lang)
    : await make(db, worker.id, { items }, { now, source, lang: worker.lang, conversationId, transcript, replaces });
  // A card that replaced one saved meanwhile is the server's answer (409); input the record refuses is the worker's (422).
  return Response.json(rest, { status: ok ? 200 : "reason" in rest ? 409 : 422 });
}
