import { getDb } from "@/lib/db/client";
import { readJsonObject } from "@/lib/http";
import { cross } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

export async function POST(request: Request) {
  const now = new Date();
  const cardId = (await readJsonObject(request))?.cardId;
  if (typeof cardId !== "string") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const { ok, ...rest } = await cross(db, worker.id, cardId, { now });
  return Response.json(rest, { status: ok ? 200 : 409 });
}
