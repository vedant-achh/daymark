import { cards } from "@/components/card-flow";
import type { CardKind } from "@/lib/agent/config";
import type { Answer } from "@/lib/engine/answer";

// What a yes to each kind of card saves through. An entry card saves through the tick's own confirm.
export type Confirmer = (cardId: string, hash: string, answer?: Answer) => ReturnType<typeof cards.confirm>;
export const confirmers: Partial<Record<CardKind, Confirmer>> = { entry: cards.confirm };
