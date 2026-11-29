import "server-only";
import { randomBytes } from "node:crypto";
import { AGENT_NAME } from "./config.ts";
import type { Mode } from "./config.ts";
import { api } from "./api.ts";
import { at, branchOf, stringAt } from "./body.ts";
import { conversationIdOf } from "./mint.ts";
import type { ProcedureName } from "./procedures.ts";

// ElevenLabs lookups are cached on globalThis for a minute, so a sync shows up without a restart.
const TTL_MS = 60_000;
type Cached<T> = { value: T; at: number };
const slot = "__daymarkEleven";
const store = (): { agent?: Cached<string | null>; procedures?: Cached<Map<string, string>> } => {
  const g = globalThis as Record<string, unknown>;
  return (g[slot] ??= {}) as ReturnType<typeof store>;
};
async function cached<T>(key: "agent" | "procedures", load: () => Promise<T>): Promise<T> {
  const s = store() as Record<string, Cached<T> | undefined>;
  const hit = s[key];
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = await load();
  s[key] = { value, at: Date.now() };
  return value;
}

// Daymark's agent id, or null when none is named that.
export function agentId(): Promise<string | null> {
  return cached("agent", async () => {
    const page = await api(`/v1/convai/agents?search=${encodeURIComponent(AGENT_NAME)}&page_size=100`);
    const agents = at(page, "agents");
    const found = Array.isArray(agents) ? agents.find((a) => at(a, "name") === AGENT_NAME) : undefined;
    return found === undefined ? null : stringAt(found, "agent_id");
  });
}

// The ids of the named procedures on the agent's main branch. A name with no published procedure is left out.
export async function procedureIds(names: readonly ProcedureName[]): Promise<string[]> {
  const byName = await cached("procedures", async () => {
    const id = await agentId();
    const ids = new Map<string, string>();
    if (id === null) return ids;
    const list = at(await api(`/v1/convai/agents/${id}/branches/${await branchOf(id)}/procedures`), "procedures");
    for (const p of Array.isArray(list) ? list : []) ids.set(stringAt(p, "name"), stringAt(p, "procedure_id"));
    return ids;
  });
  return names.flatMap((name) => byName.get(name) ?? []);
}

// A WebRTC token for voice, a one-use signed URL for chat. Only the fields the browser needs are copied out (S15).
export async function mint(mode: Mode, agent: string): Promise<{ token?: string; signedUrl?: string; conversationId: string }> {
  const q = `agent_id=${encodeURIComponent(agent)}`;
  const issue = () => randomBytes(16).toString("base64url");
  if (mode === "voice") {
    const response = await api(`/v1/convai/conversation/token?${q}`);
    const body = typeof response === "object" && response !== null ? response as Record<string, unknown> : {};
    return { token: stringAt(body, "token"), conversationId: conversationIdOf(body, issue) };
  }
  const response = await api(`/v1/convai/conversation/get-signed-url?${q}&include_conversation_id=true`);
  const body = typeof response === "object" && response !== null ? response as Record<string, unknown> : {};
  return { signedUrl: stringAt(body, "signed_url"), conversationId: conversationIdOf(body, issue) };
}

// Deletes each conversation. A 404 counts as done; any other failure throws, so the sweep keeps the account for its next run.
export async function deleteConversations(ids: string[]): Promise<void> {
  for (const id of ids) {
    try {
      await api(`/v1/convai/conversations/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch (err) {
      if (!(err instanceof Error) || !/^DELETE \S+ 404\b/.test(err.message)) throw err;
    }
  }
}
