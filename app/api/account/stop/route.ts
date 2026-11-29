import { getDb } from "@/lib/db/client";
import { sameOrigin } from "@/lib/http";
import { stopDeletion } from "@/lib/record/privacy";
import { sessionWorker } from "@/lib/session";

// Cancels the wait. It sends no body.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  await stopDeletion(db, worker.id);
  return Response.json({});
}
