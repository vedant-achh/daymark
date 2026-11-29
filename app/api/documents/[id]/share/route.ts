import { getDb } from "@/lib/db/client";
import { documentShare } from "@/lib/record/documents";
import { currentWorker } from "@/lib/session";

// A document's share text, fetched when Send is tapped so the list doesn't carry it. A read, so it is open to the demo
// the way the list is. It changes nothing.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const worker = await currentWorker(db);
  const share = await documentShare(db, worker.id, id);
  return share === null
    ? Response.json({ reason: "not_found" }, { status: 404 })
    : Response.json({ share }, { headers: { "cache-control": "no-store" } });
}
