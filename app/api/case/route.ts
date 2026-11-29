import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeCaseSummary } from "@/lib/record/case";
import { listEmployers, uuidShape } from "@/lib/record/read";
import { writer } from "@/lib/session";

// Makes the case summary for one employer and answers its id.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const employerId = body?.employerId;
  if (typeof employerId !== "string" || !uuidShape.test(employerId)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  // A visitor on the shared demo gets their own copy, and the demo's employer id turns into the copy's. An employer that
  // isn't the demo's makes no copy.
  const check = async (shared: { id: string }) =>
    (await listEmployers(db, shared.id)).some((e) => e.id === employerId) ? null : { status: 404, body: { reason: "not_found" } } as const;
  const own = await writer(db, { employerId }, { now: new Date(), check });
  if (!own.ok) return Response.json("body" in own ? own.body : { reason: own.reason }, { status: own.status });
  const { worker } = own;
  const made = await makeCaseSummary(db, worker.id, String(own.body.employerId), { now: new Date(), lang: worker.lang });
  if (made.ok) return Response.json({ id: made.id });
  return Response.json({ reason: made.reason }, { status: made.reason === "not_found" ? 404 : 422 });
}
