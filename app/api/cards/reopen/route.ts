import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { reopen } from "@/lib/record/record";
import { noCard, writer } from "@/lib/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const now = new Date();
  const body = await readJsonObject(request);
  const cardId = body?.cardId;
  if (!body || typeof cardId !== "string") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const made = await writer(db, body, { now, check: noCard });
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  const { worker } = made;
  const result = await reopen(db, worker.id, cardId, { now, lang: worker.lang });
  if (result.ok) return Response.json({ card: result.card });
  // A card the record now refuses comes back with its problems; one that isn't open comes back with its reason.
  if ("problems" in result) return Response.json({ problems: result.problems }, { status: 422 });
  return Response.json({ reason: result.reason }, { status: 409 });
}
