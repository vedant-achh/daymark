import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { type BoardPart, makeBoardDocument } from "@/lib/record/board-docs";
import { currentWorker } from "@/lib/session";

const PARTS: readonly string[] = ["sheet", "sign", "affidavit"] satisfies BoardPart[];

// Makes one part of the board pack as a document: the copy sheet, the page to sign or the age affidavit.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const part = body?.part;
  if (typeof part !== "string" || !PARTS.includes(part)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  // PARTS holds exactly the BoardPart values, checked above.
  const made = await makeBoardDocument(db, worker.id, { part: part as BoardPart }, { now: new Date(), lang: worker.lang });
  return made.ok ? Response.json({ id: made.id }) : Response.json({ reason: made.reason }, { status: 422 });
}
