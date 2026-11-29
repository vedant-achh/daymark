import { getDb } from "@/lib/db/client";
import { checkSetting, isSetting, type Setting } from "@/lib/engine/setting";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { applySetting } from "@/lib/record/worker-settings";
import { writer } from "@/lib/session";

// One setting from the Settings page, whose save button is the yes. Answers 200, or 422 with the problem to show.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  // One setting, or `changes`: several of one section's, saved in order in this one request. The first the record
  // refuses ends it, as the same settings sent one after another would have.
  const asked: unknown[] = Array.isArray(body.changes) && body.changes.length >= 1 && body.changes.length <= 8
    ? (body.changes as unknown[]) : [{ setting: body.setting, value: body.value }];
  const changes: { setting: Setting; value: string }[] = [];
  for (const one of asked) {
    const { setting, value } = (typeof one === "object" && one !== null ? one : {}) as { setting?: unknown; value?: unknown };
    if (!isSetting(setting) || typeof value !== "string" || value.length > 400) {
      return Response.json({ reason: "bad_request" }, { status: 400 });
    }
    changes.push({ setting, value });
  }
  const [first] = changes;
  const firstChecked = first && checkSetting(first.setting, first.value);
  if (firstChecked && !firstChecked.ok) return Response.json({ problem: firstChecked.problem }, { status: 422 });
  const db = await getDb();
  const now = new Date();
  // A visitor on a shared demo gets their own copy first, so the shared demo itself never changes.
  const made = await writer(db, body, { now });
  if (!made.ok) return Response.json("body" in made ? made.body : { reason: made.reason }, { status: made.status });
  for (const { setting, value } of changes) {
    const checked = checkSetting(setting, value);
    if (!checked.ok) return Response.json({ problem: checked.problem }, { status: 422 });
    const saved = await applySetting(db, made.worker.id, setting, checked.value, { now });
    if (!saved.ok) return Response.json({ problem: saved.problem }, { status: 422 });
  }
  // A page that sent its employer's id gets back the id in the visitor's own copy, so it can stay on that employer.
  return Response.json({ ok: true, ...(typeof made.body.employerId === "string" ? { employerId: made.body.employerId } : {}) });
}
