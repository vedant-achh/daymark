// The eight ways a conversation ends (spec 7.6). The SDK reports several of them the same way, so the app names each
// one itself: `app` is what the app did, and the rest is what `onDisconnect` carried.
export type Ending = "user" | "quiet" | "time_limit" | "agent" | "guardrail" | "busy" | "no_connect" | "dropped";

// ponytail: the spec's default for Busy, since the spike saw no close code (docs/research/agent-spike.md, "Not
// measured"). Replace both once a real busy close is seen.
export const BUSY_CODE = 4300;
const BUSY_REASON = /quota|limit|concurren/i;

export function endingOf(e: { reason?: string; closeCode?: number; closeReason?: string; contextType?: string;
  app?: "user" | "quiet" | "timeout" }): Ending {
  if (e.app === "quiet") return "quiet";
  if (e.app === "timeout") return "no_connect";
  if (e.app === "user") return "user";
  if (e.contextType === "max_duration_exceeded") return "time_limit";
  if (e.closeCode === BUSY_CODE || BUSY_REASON.test(e.closeReason ?? "")) return "busy";
  if (e.reason === "agent") return "agent";
  if (e.reason === "user") return "user";
  return "dropped";
}
