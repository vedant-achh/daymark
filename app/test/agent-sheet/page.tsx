import { notFound } from "next/navigation";
import { Fixture } from "./fixture";

// Browser checks of the agent sheet's pieces with fixture messages, since the real agent can't connect without a key.
// ?view= picks the state. The production build has no such page.
export default async function AgentSheetTest({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "chat" } = await searchParams;
  return <Fixture view={view} />;
}
