import { cards } from "@/components/card-flow";
import type { CardKind } from "@/lib/agent/config";
import type { Answer } from "@/lib/engine/answer";

// What a yes to each kind of card saves through. An entry card saves through the tick's own confirm.
export type Confirmer = (cardId: string, hash: string, answer?: Answer) => ReturnType<typeof cards.confirm>;
type Reply = Awaited<ReturnType<typeof cards.confirm>>;

// The first run's profile card. Its route answers in the card routes' shape, and a save is told to the window like any other.
const confirmProfile: Confirmer = async (cardId, hash, answer) => {
  const response = await fetch("/api/start/confirm", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ cardId, hash, answer }) }).catch(() => null);
  if (response === null) return null;
  const data: unknown = await response.json().catch(() => ({}));
  if (response.status === 200) window.dispatchEvent(new CustomEvent("daymark:card", { detail: { id: cardId, status: "saved" } }));
  return { status: response.status, data: typeof data === "object" && data !== null ? data : {} } as Reply; // this app's own route
};

export const confirmers: Partial<Record<CardKind, Confirmer>> = { entry: cards.confirm, profile: confirmProfile };
