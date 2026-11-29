import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { TTS_CHARS_PER_DAY, TTS_MODEL, VOICE_ID } from "@/lib/agent/config";
import { deviceOf } from "@/lib/agent/mint";
import { getDb } from "@/lib/db/client";
import { cards } from "@/lib/db/schema";
import { addDays, todayIST } from "@/lib/engine/dates";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { uuidShape } from "@/lib/record/read";
import { mintedFor, recordSpeech, speechCharsToday } from "@/lib/record/usage";
import { sessionWorker } from "@/lib/session";

const NO_STORE = { "Cache-Control": "no-store" };
const refuse = (body: object, status: number) => Response.json(body, { status, headers: NO_STORE });

// Speaks a waiting card's read-back in the agent's voice. The words come from the card in the database, never from the
// body, and only for this worker's card that is still waiting and was made in a conversation this worker minted. No audio
// is stored, and the key never leaves the server.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return refuse({ reason: "cross_site" }, 403);
  const body = await readJsonObject(request);
  const cardId = body?.cardId;
  if (typeof cardId !== "string") return refuse({ reason: "bad_request" }, 400);
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return refuse({ reason: "session" }, 401);
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return refuse({ reason: "key_not_set" }, 503);
  if (VOICE_ID === "") return refuse({ reason: "voice_not_set" }, 503);

  const now = new Date();
  const [card] = uuidShape.test(cardId)
    ? await db.select({ say: cards.say, conversationId: cards.conversationId }).from(cards)
      .where(and(eq(cards.id, cardId), eq(cards.workerId, worker.id), eq(cards.status, "open"), eq(cards.source, "agent")))
    : [];
  if (!card?.conversationId || !(await mintedFor(db, worker.id, card.conversationId, now))) {
    return refuse({ reason: "not_found" }, 404);
  }

  if ((await speechCharsToday(db, now)) + card.say.length > TTS_CHARS_PER_DAY) {
    // The cap resets at midnight IST.
    const until = new Date(`${addDays(todayIST(now), 1)}T00:00:00+05:30`).toISOString();
    return refuse({ reason: "app_limit", until }, 429);
  }
  const jar = await cookies();
  const device = deviceOf(jar.get("dm_d")?.value, () => randomBytes(16).toString("base64url"));
  await recordSpeech(db, { workerId: worker.id, device, chars: card.say.length, at: now });

  try {
    const speech = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE_ID)}/stream`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text: card.say, model_id: TTS_MODEL }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!speech.ok || !speech.body) return refuse({ reason: "provider_error" }, 502);
    // S15: a new response with the fields this route chose, not the provider's.
    return new Response(speech.body, { headers: { "Content-Type": "audio/mpeg", ...NO_STORE } });
  } catch (err) {
    // Ids and reason codes only (S11).
    console.error("agent readback: provider_error", err instanceof Error ? err.name : "unknown");
    return refuse({ reason: "provider_error" }, 502);
  }
}
