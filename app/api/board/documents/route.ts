import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeBoardDocument } from "@/lib/record/board-docs";
import { currentWorker } from "@/lib/session";

// Makes one part of the board pack as a document. Only the copy sheet so far; Task 3 adds the other parts.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (body?.part !== "sheet") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const made = await makeBoardDocument(db, worker.id, { part: body.part }, { now: new Date(), lang: worker.lang });
  return made.ok ? Response.json({ id: made.id }) : Response.json({ reason: made.reason }, { status: 422 });
}
