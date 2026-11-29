import { and, count, eq, gte, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { workers } from "@/lib/db/schema";
import { todayIST } from "@/lib/engine/dates";
import { languageOf } from "@/lib/engine/languages";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { noticeConfig, noticeShown } from "@/lib/privacy-notice";
import { setConsent } from "@/lib/record/privacy";
import { roomForVisitor, sessionWorker, WORKER_COOKIE, workerCookie } from "@/lib/session";

// New workers a day, app-wide, on this copy.
const DAILY_LIMIT = 500;

// The end of the first run's consent step: makes this visitor's own worker, logs the consent they chose, and signs the
// cookie. The worker has no name or city yet; the steps after consent fill them. A tap is the only way consent goes on,
// and this route is called from that step's button, so how is "tap".
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const consent = body?.consent;
  const language = typeof body?.lang === "string" ? languageOf(body.lang) : null;
  if (!body || !language || body.adult !== true || typeof consent !== "object" || consent === null || Array.isArray(consent)) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const { on, noticeHash } = consent as { on?: unknown; noticeHash?: unknown }; // an object, its fields checked next
  if (typeof on !== "boolean" || typeof noticeHash !== "string" || noticeHash.length > 64) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }

  const db = await getDb();
  // A browser that already holds a real record keeps it: a new cookie here would lock the worker out of it.
  const existing = await sessionWorker(db);
  if (existing && !existing.demo) return Response.json({ reason: "has_record" }, { status: 409 });
  const now = new Date();
  if (!(await roomForVisitor(db, now))) return Response.json({ reason: "copies_full" }, { status: 503 });
  // ponytail: two requests can both pass this count, so the day can end a few over 500. A lock if that ever matters.
  const [today] = await db.select({ n: count() }).from(workers)
    .where(and(isNull(workers.slug), gte(workers.createdAt, new Date(`${todayIST(now)}T00:00:00+05:30`))));
  if ((today?.n ?? 0) >= DAILY_LIMIT) return Response.json({ reason: "busy" }, { status: 503 });

  const [made] = await db.insert(workers)
    .values({ name: "", lang: language.code, pack: "construction", state: "", city: "", demo: false, createdAt: now })
    .returning({ id: workers.id });
  if (!made) throw new Error("/api/start: the worker insert returned no row");

  const result = await setConsent(db, made.id,
    { on, how: "tap", mode: "tap", noticeHash, shown: noticeShown(language.code) },
    { now, config: noticeConfig(process.env), lang: language.code });
  if (!result.ok) {
    await db.delete(workers).where(eq(workers.id, made.id)); // no worker without the consent the visitor chose
    return Response.json({ reason: result.reason }, { status: result.reason === "notice_changed" ? 409 : 403 });
  }
  (await cookies()).set({ ...WORKER_COOKIE, value: await workerCookie(db, made.id) });
  return Response.json({});
}
