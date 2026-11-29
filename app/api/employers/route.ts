import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { addEmployer } from "@/lib/record/record";
import { writer } from "@/lib/session";

// Adds an employer to the worker's list. Employers are profile data, so the sheet's save button is the yes.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const made = await writer(db, body, { now: new Date() });
  if (!made.ok) return Response.json({ reason: made.reason }, { status: made.status });
  const added = await addEmployer(db, made.worker.id, made.body);
  return added.ok ? Response.json({ id: added.employer.id }) : Response.json({ problems: added.problems }, { status: 422 });
}
