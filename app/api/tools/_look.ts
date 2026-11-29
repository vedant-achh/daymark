import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { languageOf } from "@/lib/engine/languages";
import type { Lang, RecordView } from "@/lib/engine/types";
import { isStorable } from "@/lib/engine/validate";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { readRecord } from "@/lib/record/read";
import { currentWorker, sessionWorker, WORKER_COOKIE } from "@/lib/session";

export type Look = { body: Record<string, unknown>; view: RecordView; lang: Lang; now: Date };

const isLang = (value: unknown): value is Lang => typeof value === "string" && languageOf(value) !== null;

// A text field that is left out (undefined), fine (the text) or not acceptable (null): capped and storable (S4).
export const bounded = (value: unknown, max: number): string | undefined | null =>
  value === undefined ? undefined : typeof value === "string" && value.length <= max && isStorable(value) ? value : null;

export const badRequest = (): Response => Response.json({ reason: "bad_request" }, { status: 400 });

// What the look tools' routes share (S1): the same-origin and body rules, then the signed-in worker's record. These
// routes only read, so nothing here changes anything. A refusal comes back as a Response.
export async function readLook(request: Request): Promise<Look | Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return badRequest();
  const db = await getDb();
  // A cookie that is present but fails its check (a restore on another phone retired it) is no session: the tool must not
  // answer with the shared demo's record as if it were the worker's. No cookie at all is the demo visitor, as the pages are.
  if ((await cookies()).get(WORKER_COOKIE.name) !== undefined && !(await sessionWorker(db))) {
    return Response.json({ reason: "session" }, { status: 401 });
  }
  const worker = await currentWorker(db);
  const view = await readRecord(db, worker.id);
  return { body, view, lang: isLang(body.lang) ? body.lang : worker.lang, now: new Date() };
}
