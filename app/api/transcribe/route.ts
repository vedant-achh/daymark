import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SARVAM_STT_LANGS, SARVAM_STT_MODEL, STT_MAX_BYTES, STT_MAX_S } from "@/lib/agent/config";
import { deviceOf } from "@/lib/agent/mint";
import { getDb } from "@/lib/db/client";
import { sameOrigin } from "@/lib/http";
import { readConsent } from "@/lib/record/privacy";
import { reserveListening } from "@/lib/record/usage";
import { currentWorker } from "@/lib/session";
import { sarvamConfigured, sarvamFetch, sarvamReason } from "@/lib/sarvam";

const NO_STORE = { "Cache-Control": "no-store" };
const refuse = (body: object, status: number) => Response.json(body, { status, headers: NO_STORE });
const TYPES: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/wav": "wav", "audio/mp4": "m4a" };

// Turns a worker's recording into words in a language the voice agent can't hear. The body is the audio itself, up to
// 1 MB and 30 seconds, with ?lang=<app code>&s=<seconds>. Only the demo visitor or a worker whose Talk and type consent is
// on may use it, inside a daily seconds cap. The audio goes to Sarvam and is not kept; the page puts the words in the
// text box for the worker to check, and nothing is sent to the agent from here.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return refuse({ reason: "cross_site" }, 403);
  if (!sarvamConfigured()) return refuse({ reason: "no_key" }, 503);
  const url = new URL(request.url);
  // Own keys only: "constructor" or "__proto__" in the query or the content type would otherwise find Object's own members.
  const asked = url.searchParams.get("lang") ?? "";
  const lang = Object.hasOwn(SARVAM_STT_LANGS, asked) ? SARVAM_STT_LANGS[asked] : undefined;
  const seconds = Math.ceil(Number(url.searchParams.get("s")));
  const type = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (!lang || !(seconds >= 1 && seconds <= STT_MAX_S) || !Object.hasOwn(TYPES, type) || !request.body) return refuse({ reason: "bad_request" }, 400);

  // Reading stops past the limit, so a long body costs the server only that much.
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > STT_MAX_BYTES) {
      await reader.cancel();
      return refuse({ reason: "too_big" }, 413);
    }
    parts.push(read.value);
  }
  if (size === 0) return refuse({ reason: "bad_request" }, 400);

  const db = await getDb();
  const worker = await currentWorker(db);
  if (!worker.demo && !(await readConsent(db, worker.id))) return refuse({ reason: "no_consent" }, 403);
  const jar = await cookies();
  const device = deviceOf(jar.get("dm_d")?.value, () => randomBytes(16).toString("base64url"));
  // The page says how long it recorded, but the charge can't go below what the bytes could hold: 4 KB a second is a
  // low Opus bitrate, so a large body sent as "1 second" is billed as up to the 30 seconds Sarvam will hear.
  const charged = Math.min(STT_MAX_S, Math.max(seconds, Math.ceil(size / 4_000)));
  const taken = await reserveListening(db, { workerId: worker.id, device, seconds: charged, now: new Date() });
  if (taken !== "ok") return refuse({ reason: taken }, 429);

  try {
    const form = new FormData();
    form.set("file", new Blob([Buffer.concat(parts)], { type }), `speech.${TYPES[type]}`);
    form.set("model", SARVAM_STT_MODEL);
    form.set("mode", "transcribe");
    form.set("language_code", lang);
    const res = await sarvamFetch("/speech-to-text", { method: "POST", body: form }, 20_000);
    if (!res.ok) {
      // The status number only (S11).
      console.error("transcribe: provider_error", res.status);
      return refuse({ reason: sarvamReason(res.status) }, res.status === 429 ? 429 : 502);
    }
    const out: unknown = await res.json();
    const text = out && typeof out === "object" && "transcript" in out && typeof out.transcript === "string" ? out.transcript.trim() : "";
    return Response.json({ text }, { headers: NO_STORE });
  } catch (err) {
    console.error("transcribe: provider_error", err instanceof Error ? err.name : "unknown");
    return refuse({ reason: "provider_error" }, 502);
  }
}
