import { cookies } from "next/headers";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { formatPrefs, PREFS_COOKIE, SIZES } from "@/lib/prefs";

// The reader's text size, read-aloud switch, hide-amounts switch and script, kept in the dm_p cookie. They belong to this
// browser, so no worker is needed. hide and roman may be left out, which reads as off.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const size = SIZES.find((s) => s === body?.size);
  if (!body || size === undefined || typeof body.aloud !== "boolean") return Response.json({ reason: "bad_request" }, { status: 400 });
  (await cookies()).set({ ...PREFS_COOKIE, value: formatPrefs({ size, aloud: body.aloud, hide: body.hide === true, roman: body.roman === true }) });
  return new Response(null, { status: 204 });
}
