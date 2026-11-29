import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { CONVERSATION_FRESH_MS } from "../agent/config.ts";
import type { Db } from "../db/client.ts";
import { agentUsage } from "../db/schema.ts";
import { todayIST } from "../engine/dates.ts";

const SESSION_KINDS = ["voice", "chat"] as const;

// One row per session minted.
export async function recordUse(db: Db,
  u: { workerId: string; device: string; kind: "voice" | "chat"; conversationId: string; at: Date }): Promise<void> {
  await db.insert(agentUsage).values(u);
}

// One row per read-back the app speaks through ElevenLabs, with its characters.
export async function recordSpeech(db: Db, s: { workerId: string; device: string; chars: number; at: Date }): Promise<void> {
  await db.insert(agentUsage).values({ ...s, kind: "speech" });
}

// The characters spoken since midnight IST, across the app.
export async function speechCharsToday(db: Db, now: Date): Promise<number> {
  const start = new Date(`${todayIST(now)}T00:00:00+05:30`);
  const [row] = await db.select({ n: sql<number>`coalesce(sum(${agentUsage.chars}), 0)::int` }).from(agentUsage)
    .where(and(eq(agentUsage.kind, "speech"), gte(agentUsage.at, start)));
  return row?.n ?? 0;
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
