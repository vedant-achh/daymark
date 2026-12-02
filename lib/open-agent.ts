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

// The sheet and use-agent (not the 3D orb) are fetched once the page is idle, so the first tap on Talk opens the sheet at
// once instead of waiting on two chunks. They are static files, and nothing runs until a tap. It only runs where there is an
// agent to open (the Dock calls it when the server has the key), and a worker on Data Saver, 2G or 3G keeps the old way:
// fetched on the tap, so the page's own bytes get the whole line first.
type Connection = { saveData?: boolean; effectiveType?: string };
let warmed = false;
export function warmAgent(): void {
  if (warmed || typeof window === "undefined") return;
  warmed = true;
  const line = (navigator as Navigator & { connection?: Connection }).connection;
  if (line?.saveData || /^[23]g$|^slow-2g$/.test(line?.effectiveType ?? "")) return;
  const warm = () => {
    void import("@/components/agent/use-agent").catch(() => {});
    void import("@/components/agent/agent-sheet").catch(() => {});
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 2000);
}

export function openAgent(mode: Mode, opts: { procedures?: ProcedureName[]; context?: string } = {}): void {
  if (!wanted) {
    wanted = true;
    for (const listener of listeners) listener();
  }
  void import("@/components/agent/use-agent").then((m) => m.openAgent(mode, opts));
}
