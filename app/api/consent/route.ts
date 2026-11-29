import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { noticeConfig, noticeShown } from "@/lib/privacy-notice";
import { setConsent } from "@/lib/record/privacy";
import { sessionWorker } from "@/lib/session";

// The Privacy switch. The server sets how, mode and shown: a tap on the switch is the only way consent goes on (§9).
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { on, noticeHash, recordings } = body;
  if (typeof on !== "boolean" || typeof noticeHash !== "string" || noticeHash.length > 64
    || (recordings !== undefined && typeof recordings !== "boolean")) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await sessionWorker(db); // the shared demo has no consent to give
  if (!worker) return Response.json({ reason: "no_session" }, { status: 403 });
  const result = await setConsent(db, worker.id,
    { on, recordings, how: "tap", mode: "tap", noticeHash, shown: noticeShown(worker.lang) },
    { now: new Date(), config: noticeConfig(process.env), lang: worker.lang });
  if (result.ok) return Response.json({ on });
  return Response.json({ reason: result.reason }, { status: result.reason === "notice_changed" ? 409 : 403 });
}
