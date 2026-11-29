import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { CONVERSATION_FRESH_MS, LIMITS, SARVAM_CHARS_PER_DAY, STT_SECONDS_PER_DAY, STT_SECONDS_PER_DEVICE, TTS_CHARS_PER_DAY } from "../agent/config.ts";
import type { Db } from "../db/client.ts";
import { agentUsage } from "../db/schema.ts";
import { todayIST } from "../engine/dates.ts";

const SESSION_KINDS = ["voice", "chat"] as const;

// One row per session minted.
export async function recordUse(db: Db,
  u: { workerId: string; device: string; kind: "voice" | "chat"; conversationId: string; at: Date }): Promise<void> {
  await db.insert(agentUsage).values(u);
}

// Takes one read-back's characters from today's caps and records them, or says which cap it would pass. The caps are
// per device and across the app, since midnight IST. The check and the insert run in one transaction under one advisory
// lock, so requests that arrive together can't all pass the check and overshoot.
export async function reserveSpeech(db: Db, s: { workerId: string; device: string; chars: number; now: Date; provider?: "sarvam" }):
  Promise<"ok" | "device_limit" | "app_limit"> {
  // Sarvam's characters are counted on their own, against their own app-wide cap.
  const kind = s.provider ?? "speech";
  const appCap = s.provider === "sarvam" ? SARVAM_CHARS_PER_DAY : TTS_CHARS_PER_DAY;
  const start = new Date(`${todayIST(s.now)}T00:00:00+05:30`);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('agent_usage_speech'))`);
    const used = async (device?: string) => {
      const [row] = await tx.select({ n: sql<number>`coalesce(sum(${agentUsage.chars}), 0)::int` }).from(agentUsage).where(and(
        eq(agentUsage.kind, kind), gte(agentUsage.at, start), device === undefined ? undefined : eq(agentUsage.device, device)));
      return row?.n ?? 0;
    };
    if ((await used(s.device)) + s.chars > LIMITS.speechCharsPerDevice) return "device_limit";
    if ((await used()) + s.chars > appCap) return "app_limit";
    await tx.insert(agentUsage).values({ workerId: s.workerId, device: s.device, kind, chars: s.chars, at: s.now });
    return "ok";
  });
}

// Takes one recording's seconds (kept in the chars column) from today's listening caps, same locking as reserveSpeech.
export async function reserveListening(db: Db, s: { workerId: string; device: string; seconds: number; now: Date }):
  Promise<"ok" | "device_limit" | "app_limit"> {
  const start = new Date(`${todayIST(s.now)}T00:00:00+05:30`);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('agent_usage_speech'))`);
    const used = async (device?: string) => {
      const [row] = await tx.select({ n: sql<number>`coalesce(sum(${agentUsage.chars}), 0)::int` }).from(agentUsage).where(and(
        eq(agentUsage.kind, "stt"), gte(agentUsage.at, start), device === undefined ? undefined : eq(agentUsage.device, device)));
      return row?.n ?? 0;
    };
    if ((await used(s.device)) + s.seconds > STT_SECONDS_PER_DEVICE) return "device_limit";
    if ((await used()) + s.seconds > STT_SECONDS_PER_DAY) return "app_limit";
    await tx.insert(agentUsage).values({ workerId: s.workerId, device: s.device, kind: "stt", chars: s.seconds, at: s.now });
    return "ok";
  });
}

// Whether this worker minted that conversation in the last 30 minutes.
export async function mintedFor(db: Db, workerId: string, conversationId: string, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - CONVERSATION_FRESH_MS);
  const rows = await db.select({ id: agentUsage.id }).from(agentUsage).where(and(
    eq(agentUsage.workerId, workerId), eq(agentUsage.conversationId, conversationId),
    inArray(agentUsage.kind, SESSION_KINDS), gte(agentUsage.at, since))).limit(1);
  return rows.length > 0;
}

// The sessions minted since midnight IST, for one device or the whole app.
export async function usedToday(db: Db, by: { device?: string }, now: Date): Promise<number> {
  const start = new Date(`${todayIST(now)}T00:00:00+05:30`);
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(agentUsage).where(and(
    inArray(agentUsage.kind, SESSION_KINDS), gte(agentUsage.at, start),
    by.device === undefined ? undefined : eq(agentUsage.device, by.device)));
  return row?.n ?? 0;
}
