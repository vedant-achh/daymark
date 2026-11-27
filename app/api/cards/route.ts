import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db/client";
import { isPlainObject, isStorable } from "@/lib/engine/validate";
import { getWorker } from "@/lib/record/read";
import { prepare, preview } from "@/lib/record/record";

// Text Postgres can store, or no value at all.
const isOptionalText = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && isStorable(value));

export async function POST(request: NextRequest) {
  const now = new Date();
  const body: unknown = await request.json().catch(() => undefined);
  if (!isPlainObject(body)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { items, source = "hand", conversationId, transcript } = body;
  if ((source !== "hand" && source !== "agent") || !isOptionalText(conversationId) || !isOptionalText(transcript)) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await getWorker(db, "ramesh");
  if (!worker) throw new Error("demo worker ramesh is missing");
  // The card's own input goes to the record as it came, and the record says what's wrong with it.
  const { ok, ...rest } = request.nextUrl.searchParams.get("preview") === "1"
    ? await preview(db, worker.id, { items }, now, worker.lang)
    : await prepare(db, worker.id, { items }, { now, source, lang: worker.lang, conversationId, transcript });
  return Response.json(rest, { status: ok ? 200 : 422 });
}
