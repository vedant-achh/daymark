import { getDb } from "@/lib/db/client";
import { readJsonObject } from "@/lib/http";
import { editEmployer } from "@/lib/record/record";
import { currentWorker } from "@/lib/session";

// Changes one of the worker's employers. An id that isn't one of theirs is not found.
export async function POST(request: Request, { params }: RouteContext<"/api/employers/[id]">) {
  const { id } = await params;
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await currentWorker(db);
  const edited = await editEmployer(db, worker.id, id, body);
  if (edited.ok) return Response.json({ id: edited.employer.id });
  if (edited.problems.some((p) => p.code === "employer_unknown")) return Response.json({ reason: "not_found" }, { status: 404 });
  return Response.json({ problems: edited.problems }, { status: 422 });
}
