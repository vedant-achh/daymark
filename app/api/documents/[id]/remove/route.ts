import { getDb } from "@/lib/db/client";
import { sameOrigin } from "@/lib/http";
import { removeDocument } from "@/lib/record/documents";
import { sessionWorker } from "@/lib/session";

// Takes a document off the worker's list. The record stays. It sends no body, so there is none to read.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const { id } = await params;
  const db = await getDb();
  const worker = await sessionWorker(db); // the shared demo's documents aren't for a visitor to remove
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  return (await removeDocument(db, worker.id, id))
    ? Response.json({})
    : Response.json({ reason: "not_found" }, { status: 404 });
}
