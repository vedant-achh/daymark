import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { listEmployers, uuidShape } from "@/lib/record/read";
import { makeVouch, MAX_DAYS } from "@/lib/record/vouch";
import { writer } from "@/lib/session";

// The worker asks a co-worker to vouch for some days at one employer. Answers the share text with the private link in it.
// The days come from the worker's own record when the link is made, and the record is only read.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const { employerId, name, from, to } = body ?? {};
  if (typeof employerId !== "string" || !uuidShape.test(employerId) || typeof name !== "string" || name.length > 200
    || typeof from !== "string" || from.length > 10 || typeof to !== "string" || to.length > 10) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const now = new Date();
  // A visitor on a shared demo gets their own copy first; the demo's employer id is mapped to the copy's. An employer that
  // isn't the demo's makes no copy.
  const check = async (shared: { id: string }) =>
    (await listEmployers(db, shared.id)).some((e) => e.id === employerId) ? null : { status: 404, body: { reason: "no_employer" } } as const;
  const own = await writer(db, { employerId }, { now, check });
  if (!own.ok) return Response.json("body" in own ? own.body : { reason: own.reason }, { status: own.status });
  const mapped = typeof own.body.employerId === "string" ? own.body.employerId : employerId;
  // sameOrigin has passed, so the Origin header is this site's own: the link the co-worker opens is built on it.
  const origin = new URL(request.headers.get("origin") ?? request.url).origin;
  const made = await makeVouch(db, own.worker.id, mapped, { name, from, to }, { now, lang: own.worker.lang, origin });
  if (made.ok) return Response.json({ share: made.share });
  return Response.json({ reason: made.reason, max: MAX_DAYS }, { status: made.reason === "no_employer" ? 404 : 422 });
}
