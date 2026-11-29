import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { editEmployer, employerProblems } from "@/lib/record/record";
import { writer } from "@/lib/session";

// Changes one of the worker's employers. An id that isn't one of theirs is not found.
export async function POST(request: Request, { params }: RouteContext<"/api/employers/[id]">) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const { id } = await params;
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  // The id rides inside what writer remaps, so a demo employer's id turns into the visitor's copy's.
  // An id that isn't the demo's, or a profile its record would refuse, makes no copy.
  const check = async (shared: { id: string }) => {
    const problems = await employerProblems(db, shared.id, body, id);
    if (problems.length === 0) return null;
    return problems.some((p) => p.code === "employer_unknown")
      ? { status: 404, body: { reason: "not_found" } } as const : { status: 422, body: { problems } } as const;
  };
  const made = await writer(db, { id, body }, { now: new Date(), check });
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  const edited = await editEmployer(db, made.worker.id, String(made.body.id), made.body.body as Record<string, unknown>);
  if (edited.ok) return Response.json({ id: edited.employer.id });
  if (edited.problems.some((p) => p.code === "employer_unknown")) return Response.json({ reason: "not_found" }, { status: 404 });
  return Response.json({ problems: edited.problems }, { status: 422 });
}
