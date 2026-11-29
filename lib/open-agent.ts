import type { Mode } from "@/lib/agent/config";
import type { ProcedureName } from "@/lib/agent/procedures";

// The dock's and the first run's way to open the agent without importing the ElevenLabs SDK. The first call marks the
// agent wanted (AgentSheetLazy mounts the sheet) and loads use-agent; its openAgent keeps the request, so a sheet that
// mounts after it still starts on it.
let wanted = false;
const listeners = new Set<() => void>();
export const subscribeWanted = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const agentWanted = (): boolean => wanted;

export function openAgent(mode: Mode, opts: { procedures?: ProcedureName[]; context?: string } = {}): void {
  if (!wanted) {
    wanted = true;
    for (const listener of listeners) listener();
  }
  void import("@/components/agent/use-agent").then((m) => m.openAgent(mode, opts));
}
