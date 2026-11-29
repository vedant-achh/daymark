import { getDb } from "@/lib/db/client";
import { checkSetting, isSetting } from "@/lib/engine/setting";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { applySetting } from "@/lib/record/worker-settings";
import { writer } from "@/lib/session";

// One setting from the Settings page, whose save button is the yes. Answers 200, or 422 with the problem to show.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { setting, value } = body;
  if (!isSetting(setting) || typeof value !== "string" || value.length > 400) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const checked = checkSetting(setting, value);
  if (!checked.ok) return Response.json({ problem: checked.problem }, { status: 422 });
  const db = await getDb();
  const now = new Date();
  // A visitor on a shared demo gets their own copy first, so the shared demo itself never changes.
  const made = await writer(db, body, { now });
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  const saved = await applySetting(db, made.worker.id, setting, checked.value, { now });
  return saved.ok ? Response.json({ ok: true }) : Response.json({ problem: saved.problem }, { status: 422 });
}
