import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { noticeConfig, noticeShown } from "@/lib/privacy-notice";
import { setConsent } from "@/lib/record/privacy";
import { writer } from "@/lib/session";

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
  const now = new Date();
  const made = await writer(db, body, { now }); // the shared demo has no consent to give, so a demo visitor gets a copy
  if (!made.ok) return Response.json({ reason: made.reason }, { status: made.status });
  const { worker } = made;
  const result = await setConsent(db, worker.id,
    { on, recordings, how: "tap", mode: "tap", noticeHash, shown: noticeShown(worker.lang) },
    { now, config: noticeConfig(process.env), lang: worker.lang });
  if (result.ok) return Response.json({ on });
  return Response.json({ reason: result.reason }, { status: result.reason === "notice_changed" ? 409 : 403 });
}
