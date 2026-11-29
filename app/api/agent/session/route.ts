import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { addDays, todayIST } from "@/lib/engine/dates";
import { sameOrigin, readJsonObject } from "@/lib/http";
import { agentId, mint, procedureIds } from "@/lib/agent/eleven";
import { contextLine } from "@/lib/agent/context";
import { deviceOf } from "@/lib/agent/mint";
import { LIMITS, type Mode } from "@/lib/agent/config";
import { PROCEDURES, START_PROCEDURES, type ProcedureName } from "@/lib/agent/procedures";
import { readConsent } from "@/lib/record/privacy";
import { readRecord } from "@/lib/record/read";
import { recordUse, usedToday } from "@/lib/record/usage";
import { sessionWorker } from "@/lib/session";

const DEVICE_COOKIE = "dm_d";
const MAX_NAMES = 5;
const NO_STORE = { "Cache-Control": "no-store" };
const refuse = (body: object, status: number) => Response.json(body, { status, headers: NO_STORE });
const names = new Set<string>(PROCEDURES.map((p) => p.name));

// Mints an ElevenLabs session for a signed-in worker whose consent is on. Nothing is minted before the key, the consent
// and the daily caps have passed (S1, S13).
export async function POST(request: Request) {
  if (!sameOrigin(request)) return refuse({ reason: "cross_site" }, 403);
  const body = await readJsonObject(request);
  const mode = body?.mode;
  const asked = body?.procedures ?? [];
  if (!body || (mode !== "voice" && mode !== "chat") || !Array.isArray(asked) || asked.length > MAX_NAMES
    || !asked.every((n) => typeof n === "string" && names.has(n))) return refuse({ reason: "bad_request" }, 400);
  const db = await getDb();
  const worker = await sessionWorker(db);
  if (!worker) return refuse({ reason: "session" }, 401);
  if (!process.env.ELEVENLABS_API_KEY) return refuse({ reason: "key_not_set" }, 503);
  if (!(await readConsent(db, worker.id))) return refuse({ reason: "no_consent" }, 403);

  const now = new Date();
  const jar = await cookies();
  const device = deviceOf(jar.get(DEVICE_COOKIE)?.value, () => randomBytes(16).toString("base64url"));
  const [byDevice, byApp] = await Promise.all([usedToday(db, { device }, now), usedToday(db, {}, now)]);
  if (byDevice >= LIMITS.sessionsPerDevice || byApp >= LIMITS.sessionsPerApp) {
    // The caps reset at midnight IST.
    const until = new Date(`${addDays(todayIST(now), 1)}T00:00:00+05:30`).toISOString();
    return refuse({ reason: byDevice >= LIMITS.sessionsPerDevice ? "device_limit" : "app_limit", until }, 429);
  }

  try {
    const agent = await agentId();
    if (agent === null) return refuse({ reason: "agent_missing" }, 503);
    const wanted = [...new Set<ProcedureName>([...START_PROCEDURES, ...(asked as ProcedureName[])])];
    const startProcedureIds = (await procedureIds(wanted)).slice(0, MAX_NAMES);
    const minted = await mint(mode as Mode, agent);
    await recordUse(db, { workerId: worker.id, device, kind: mode as Mode, conversationId: minted.conversationId, at: now });
    jar.set({ name: DEVICE_COOKIE, value: device, httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === "production" });
    const context = contextLine(await readRecord(db, worker.id), "home", now, worker.lang);
    return Response.json({ mode, ...minted, context, startProcedureIds }, { headers: NO_STORE });
  } catch (err) {
    // Ids and reason codes only (S11): the message can carry the provider's text.
    console.error("agent session: provider_error", err instanceof Error ? err.name : "unknown");
    return refuse({ reason: "provider_error" }, 502);
  }
}

