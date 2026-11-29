import { notFound } from "next/navigation";
import { Fixture } from "./fixture";
import { Replay } from "./replay";

// Browser checks of the agent sheet's pieces with fixture messages, since the real agent can't connect without a key.
// ?view= picks the state; ?view=replay&step=0..6 (or &play=1) runs the voice entry flow with mocked tool calls. The production
// build has no such page.
export default async function AgentSheetTest({ searchParams }: { searchParams: Promise<{ view?: string; step?: string; play?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "chat", step = "0", play } = await searchParams;
  if (view === "replay") return <Replay step={Math.min(6, Math.max(0, Number(step) || 0))} play={play === "1"} />;
  return <Fixture view={view} />;
}
