import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { TOKEN_SHAPE } from "@/lib/record/hisaab";
import { answerVouch, lastFour, personName } from "@/lib/record/vouch";

// A co-worker's answer. There is no session and no account: the link's token is the permission, and it lets one answer be
// written to one table and nothing else. The first answer is kept; a later one is refused with 409 and the answer that
// stands. Only a name and, if given, the last four digits of a phone are taken. Never an Aadhaar number.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const { token, verdict, name, phone } = body ?? {};
  if (typeof token !== "string" || !TOKEN_SHAPE.test(token) || (verdict !== "yes" && verdict !== "no")
    || typeof name !== "string" || name.length > 200 || (phone !== undefined && phone !== null && (typeof phone !== "string" || phone.length > 20))) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const clean = personName(name);
  if (clean === null) return Response.json({ reason: "bad_name" }, { status: 422 });
  const last4 = lastFour(phone);
  if (last4 === false) return Response.json({ reason: "bad_phone" }, { status: 422 });
  const done = await answerVouch(await getDb(), token, { verdict, name: clean, last4 }, new Date());
  if (done.ok) return Response.json({ ok: true });
  if (done.reason === "already") return Response.json({ reason: "already_answered", answer: done.answer }, { status: 409 });
  return Response.json({ reason: "not_found" }, { status: 404 });
}
