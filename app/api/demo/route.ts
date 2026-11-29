import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { getWorker } from "@/lib/record/read";
import { WORKER_COOKIE, workerCookie } from "@/lib/session";

// Switches this browser to one of the two demo workers. Only their slugs pass: getWorker also takes an id, and an id
// here would sign a cookie for any worker.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const slug = (await readJsonObject(request))?.slug;
  if (slug !== "ramesh" && slug !== "selvi") return Response.json({ reason: "bad_request" }, { status: 400 });
  const db = await getDb();
  const worker = await getWorker(db, slug);
  if (!worker) throw new Error(`/api/demo: the ${slug} demo worker is missing`);
  (await cookies()).set({ ...WORKER_COOKIE, value: await workerCookie(db, worker.id) });
  return new Response(null, { status: 204 });
}
