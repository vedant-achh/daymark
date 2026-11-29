import { getDb } from "@/lib/db/client";
import { sameOrigin } from "@/lib/http";
import { startDeletion } from "@/lib/record/privacy";
import { sessionWorker } from "@/lib/session";

// Starts the 7 day wait (S18). It needs a signed cookie, never the demo fallback, and sends no body.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const started = await startDeletion(db, worker.id, { how: "tap", mode: "tap" }, { now: new Date() });
  return started.ok
    ? Response.json({ deleteAfter: started.deleteAfter.toISOString() })
    : Response.json({ reason: started.reason }, { status: 403 });
}
