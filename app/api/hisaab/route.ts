import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeHisaab } from "@/lib/record/hisaab";
import { listEmployers, uuidShape } from "@/lib/record/read";
import { writer } from "@/lib/session";

// Makes the weekly hisaab for one employer and answers its id and share text. The week is the last full one.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const employerId = body?.employerId;
  if (typeof employerId !== "string" || !uuidShape.test(employerId)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const now = new Date();
  // A visitor on a shared demo gets their own copy first; the demo's employer id is mapped to the copy's. An employer that
  // isn't the demo's makes no copy.
  const check = async (shared: { id: string }) =>
    (await listEmployers(db, shared.id)).some((e) => e.id === employerId) ? null : { status: 404, body: { reason: "no_employer" } } as const;
  const own = await writer(db, { employerId }, { now, check });
  if (!own.ok) return Response.json("body" in own ? own.body : { reason: own.reason }, { status: own.status });
  const mapped = typeof own.body.employerId === "string" ? own.body.employerId : employerId;
  // sameOrigin has passed, so the Origin header is this site's own: the link the employer opens is built on it.
  const origin = new URL(request.headers.get("origin") ?? request.url).origin;
  const made = await makeHisaab(db, own.worker.id, mapped, { now, lang: own.worker.lang, origin });
  if (made.ok) return Response.json({ id: made.id, share: made.share });
  return Response.json({ reason: made.reason }, { status: made.reason === "no_employer" ? 404 : 422 });
}
