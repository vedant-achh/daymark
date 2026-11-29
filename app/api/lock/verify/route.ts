import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { codeIsMine } from "@/lib/record/restore";
import { sessionWorker } from "@/lib/session";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_TYPED = 40;

// The app lock's way back (pain point 16): says whether a typed restore code is the code of the phone's own worker. It
// changes nothing, so the code keeps working. 200 is a match, 422 a code that is wrong or isn't 16 digits, and 409 says
// there is no code to check against (no session, no code, no pepper), where the lock lets go instead of keeping the
// worker out of their own record. Brute force is the firewall's to stop, as it is for /api/restore.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403, headers: NO_STORE });
  const code = (await readJsonObject(request))?.code;
  if (typeof code !== "string" || code.length > MAX_TYPED) {
    return Response.json({ reason: "bad_request" }, { status: 400, headers: NO_STORE });
  }
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return Response.json({ reason: "no_code" }, { status: 409, headers: NO_STORE });
  const verdict = await codeIsMine(db, worker.id, code);
  if (verdict === "yes") return new Response(null, { status: 204, headers: NO_STORE });
  if (verdict === "no_code") return Response.json({ reason: verdict }, { status: 409, headers: NO_STORE });
  return Response.json({ reason: verdict === "bad_code" ? "bad_code" : "no_match" }, { status: 422, headers: NO_STORE });
}
