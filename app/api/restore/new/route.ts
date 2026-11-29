import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { newRestoreCode } from "@/lib/record/restore";
import { sessionWorker } from "@/lib/session";

const NO_STORE = { "Cache-Control": "no-store" };

// Makes the worker a new restore code, which retires the old one (B24). It takes {} and needs the signed cookie: a
// phone with no worker of its own gets 401, never the demo fallback. The code travels in this answer and nowhere else.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403, headers: NO_STORE });
  if ((await readJsonObject(request)) === null) return Response.json({ reason: "bad_request" }, { status: 400, headers: NO_STORE });
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401, headers: NO_STORE });
  const made = await newRestoreCode(db, worker.id);
  return made.ok
    ? Response.json({ code: made.code }, { headers: NO_STORE })
    : Response.json({ reason: made.reason }, { status: made.reason === "not_set_up" ? 503 : 403, headers: NO_STORE });
}
