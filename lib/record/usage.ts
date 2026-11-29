import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { CONVERSATION_FRESH_MS } from "../agent/config.ts";
import type { Db } from "../db/client.ts";
import { agentUsage } from "../db/schema.ts";
import { todayIST } from "../engine/dates.ts";

const SESSION_KINDS = ["voice", "chat"] as const;

// One row per session minted. Nothing counts speech, since the app's own read-backs use the phone's voice.
export async function recordUse(db: Db,
  u: { workerId: string; device: string; kind: "voice" | "chat"; conversationId: string; at: Date }): Promise<void> {
  await db.insert(agentUsage).values(u);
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
