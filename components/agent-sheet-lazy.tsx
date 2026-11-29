"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { Worker } from "@/components/agent/use-agent";
import { agentWanted, subscribeWanted } from "@/lib/open-agent";

// The agent sheet and the ElevenLabs SDK under it load on the first tap of Talk or Type, not with the page.
const AgentSheet = dynamic(() => import("@/components/agent/agent-sheet").then((m) => m.AgentSheet), { ssr: false });

export function AgentSheetLazy(props: { worker: Worker; mark: string }) {
  const wanted = useSyncExternalStore(subscribeWanted, agentWanted, () => false);
  return wanted ? <AgentSheet {...props} /> : null;
}
