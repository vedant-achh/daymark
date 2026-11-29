import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { addCoworker } from "@/lib/record/coworkers";
import { writer } from "@/lib/session";

// Names a co-worker for one of the worker's employers. A demo worker's visitor gets a copy first, as any write does.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body || typeof body.employerId !== "string" || typeof body.name !== "string" || (body.phone !== undefined && typeof body.phone !== "string")) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const made = await writer(db, body, { now: new Date() });
  if (!made.ok) return Response.json({ reason: made.reason }, { status: made.status });
  const { employerId, name, phone } = made.body;
  const added = await addCoworker(db, made.worker.id, String(employerId), { name: String(name), phone: typeof phone === "string" ? phone : undefined });
  return added.ok ? Response.json({ id: added.id }) : Response.json({ reason: added.reason }, { status: 422 });
}
