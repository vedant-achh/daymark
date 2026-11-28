import { getDb } from "@/lib/db/client";
import { readJsonObject } from "@/lib/http";
import { addEmployer } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

// Adds an employer to the worker's list. Employers are profile data, so the sheet's save button is the yes.
export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const added = await addEmployer(db, worker.id, body);
  return added.ok ? Response.json({ id: added.employer.id }) : Response.json({ problems: added.problems }, { status: 422 });
}
