import { getDb } from "@/lib/db/client";
import { readJsonObject } from "@/lib/http";
import { reopen } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

export async function POST(request: Request) {
  const now = new Date();
  const cardId = (await readJsonObject(request))?.cardId;
  if (typeof cardId !== "string") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const result = await reopen(db, worker.id, cardId, { now, lang: worker.lang });
  if (result.ok) return Response.json({ card: result.card });
  // A card the record now refuses comes back with its problems; one that isn't open comes back with its reason.
  if ("problems" in result) return Response.json({ problems: result.problems }, { status: 422 });
  return Response.json({ reason: result.reason }, { status: 409 });
}
