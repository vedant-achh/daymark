import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { ELEVEN_FIRST, SARVAM_TTS_MODEL, SARVAM_VOICES, SARVAM_WAIT_MS, TTS_LANGS, TTS_MODEL, VOICE_ID } from "@/lib/agent/config";
import { deviceOf } from "@/lib/agent/mint";
import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { readConsent } from "@/lib/record/privacy";
import { reserveSpeech } from "@/lib/record/usage";
import { sarvamConfigured, sarvamFetch, sarvamReason } from "@/lib/sarvam";
import { currentWorker } from "@/lib/session";

const MAX_CHARS = 600;
const CACHE_MAX = 64;
const NO_STORE = { "Cache-Control": "no-store" };
const refuse = (body: object, status: number) => Response.json(body, { status, headers: NO_STORE });
// private: the browser may keep it for a day, a CDN never.
const audioHeaders = { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" };

// Audio already made on this instance, newest last. Card text is private, so it is never shared past the instance and
// the key is a hash of the provider, voice, language and words.
// ponytail: per instance and gone on a cold start; a shared store only if repeats prove common.
const made = new Map<string, Buffer>();
const remember = (key: string, audio: Buffer) => {
  made.delete(key);
  made.set(key, audio);
  if (made.size > CACHE_MAX) made.delete(made.keys().next().value as string);
};
const keyOf = (provider: string, voice: string, lang: string, text: string) =>
  createHash("sha256").update(`${provider}\n${voice}\n${lang}\n${text}`).digest("hex");

type Provider = {
  name: "sarvam" | "elevenlabs";
  cacheKey: string;
  // Audio bytes, or a stream of them, or null when the provider couldn't make it.
  make(): Promise<Buffer | ReadableStream<Uint8Array> | null>;
};

// Sarvam answers JSON with the audio in base64, so it is decoded here and sent on as bytes.
const sarvam = (text: string, lang: string, voice: { code: string; speaker: string }): Provider => ({
  name: "sarvam",
  cacheKey: keyOf("sarvam", `${SARVAM_TTS_MODEL}:${voice.speaker}`, lang, text),
  async make() {
    try {
      const res = await sarvamFetch("/text-to-speech", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, language_code: voice.code, model: SARVAM_TTS_MODEL, speaker: voice.speaker,
          output_audio_codec: "mp3", enable_preprocessing: true }) }, SARVAM_WAIT_MS);
      if (!res.ok) {
        console.error("speak: sarvam", sarvamReason(res.status), res.status);
        return null;
      }
      const data: unknown = await res.json();
      const audio = data && typeof data === "object" && "audios" in data && Array.isArray(data.audios) ? data.audios[0] : undefined;
      return typeof audio === "string" && audio !== "" ? Buffer.from(audio, "base64") : null;
    } catch (err) {
      console.error("speak: sarvam", err instanceof Error ? err.name : "unknown");
      return null;
    }
  },
});

const elevenlabs = (text: string, lang: string, key: string): Provider => ({
  name: "elevenlabs",
  cacheKey: keyOf("elevenlabs", `${TTS_MODEL}:${VOICE_ID}`, lang, text),
  async make() {
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE_ID)}/stream`, {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ text, model_id: TTS_MODEL, language_code: lang }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok || !res.body) {
        // The status number only (S11).
        console.error("speak: elevenlabs", res.status);
        return null;
      }
      return res.body;
    } catch (err) {
      console.error("speak: elevenlabs", err instanceof Error ? err.name : "unknown");
      return null;
    }
  },
});

// Reads a card's words aloud: in Sarvam's Bulbul where it speaks the language (with a few seconds to answer), else, or
// when Sarvam fails or its daily cap is spent, in the agent's ElevenLabs voice and model (lib/agent/config.ts). Only for a
// visitor on the demo or a worker whose Talk and type consent is on, up to 600 characters, inside the daily speech caps.
// Nothing is stored and neither key leaves the server. The page falls back to the phone's voice on any answer but audio,
// so the status number is all it needs.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return refuse({ reason: "cross_site" }, 403);
  const body = await readJsonObject(request);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const lang = typeof body?.lang === "string" ? body.lang.toLowerCase() : "";
  if (text === "" || text.length > MAX_CHARS || !TTS_LANGS.has(lang)) return refuse({ reason: "bad_request" }, 400);

  const elevenKey = process.env.ELEVENLABS_API_KEY;
  const voice = SARVAM_VOICES[lang];
  const chain: Provider[] = [];
  if (voice && sarvamConfigured()) chain.push(sarvam(text, lang, voice));
  if (elevenKey && VOICE_ID !== "") chain[ELEVEN_FIRST.has(lang) ? "unshift" : "push"](elevenlabs(text, lang, elevenKey));
  if (chain.length === 0) return refuse({ reason: "key_not_set" }, 503);

  const db = await getDb();
  // The signed worker, or the shared demo for a visitor with no cookie. The demo's words are made up, so only a real
  // worker's record needs the consent the notice describes.
  const worker = await currentWorker(db);
  if (!worker.demo && !(await readConsent(db, worker.id))) return refuse({ reason: "no_consent" }, 403);

  // The cache is per worker, so a fast hit can't tell one worker that another's card had the same words.
  const own = (key: string) => `${worker.id}:${key}`;
  for (const provider of chain) {
    const hit = made.get(own(provider.cacheKey));
    if (hit) {
      remember(own(provider.cacheKey), hit);
      return new Response(new Uint8Array(hit), { headers: audioHeaders });
    }
  }

  const jar = await cookies();
  const device = deviceOf(jar.get("dm_d")?.value, () => randomBytes(16).toString("base64url"));
  let capped: "device_limit" | "app_limit" | null = null;
  for (const provider of chain) {
    const taken = await reserveSpeech(db, { workerId: worker.id, device, chars: text.length, now: new Date(),
      provider: provider.name === "sarvam" ? "sarvam" : undefined });
    if (taken !== "ok") {
      capped = taken;
      continue;
    }
    const audio = await provider.make();
    if (audio === null) continue;
    if (!("pipeThrough" in audio)) {
      remember(own(provider.cacheKey), audio);
      return new Response(new Uint8Array(audio), { headers: audioHeaders });
    }
    // The audio goes to the page as it arrives, and a copy is kept once it has all come through.
    const chunks: Uint8Array[] = [];
    const tee = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        chunks.push(chunk);
        controller.enqueue(chunk);
      },
      flush() {
        remember(own(provider.cacheKey), Buffer.concat(chunks));
      },
    });
    // S15: a new response with the fields this route chose, not the provider's.
    return new Response(audio.pipeThrough(tee), { headers: audioHeaders });
  }
  return capped ? refuse({ reason: capped }, 429) : refuse({ reason: "provider_error" }, 502);
}
