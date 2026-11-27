import { getDb } from "@/lib/db/client";
import { isPlainObject } from "@/lib/engine/validate";
import { getWorker } from "@/lib/record/read";
import { cross } from "@/lib/record/record";

export async function POST(request: Request) {
  const now = new Date();
  const body: unknown = await request.json().catch(() => undefined);
  const cardId = isPlainObject(body) ? body.cardId : undefined;
  if (typeof cardId !== "string") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await getWorker(db, "ramesh");
  if (!worker) throw new Error("demo worker ramesh is missing");
  const { ok, ...rest } = await cross(db, worker.id, cardId, { now });
  return Response.json(rest, { status: ok ? 200 : 409 });
}
