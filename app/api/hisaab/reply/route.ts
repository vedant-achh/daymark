import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { answerHisaab, NOTE_MAX, TOKEN_SHAPE } from "@/lib/record/hisaab";

// The employer's answer to a hisaab. There is no session and no account: the link's token is the permission, and it lets
// one answer be written to one table and nothing else. The first answer is kept; a later one is refused with 409 and the
// answer that stands.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const { token, verdict, note } = body ?? {};
  if (typeof token !== "string" || !TOKEN_SHAPE.test(token) || (verdict !== "ok" && verdict !== "wrong")
    || (note !== undefined && note !== null && typeof note !== "string")) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  // Control characters go (Postgres refuses a NUL), and what is left is trimmed.
  const text = typeof note === "string" ? note.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim() : "";
  if ([...text].length > NOTE_MAX) return Response.json({ reason: "note_too_long", max: NOTE_MAX }, { status: 422 });
  // A note goes with "something is wrong" only, and a blank one is none.
  const kept = verdict === "wrong" && text !== "" ? text : null;
  const done = await answerHisaab(await getDb(), token, { verdict, note: kept }, new Date());
  if (done.ok) return Response.json({ ok: true });
  if (done.reason === "already") return Response.json({ reason: "already_answered", reply: done.reply }, { status: 409 });
  return Response.json({ reason: "not_found" }, { status: 404 });
}
