import type { Answer } from "../engine/answer.ts";
import type { CardKind } from "./config.ts";

// Task 7's shapes, made here first for the fix and removal tools. Task 7 adds prepareEntry, answerCard and cardStatus.
// What a card route answers, as Phase 1's `cards` functions give it: null when the network failed.
export type Reply = { status: number; data: Record<string, unknown> } | null;
// The card routes a tool handler calls. Tests pass a fake one.
export type CardsApi = { make(body: object): Promise<Reply>; confirm(kind: CardKind, cardId: string, hash: string, answer?: Answer): Promise<Reply>; undo(cardId: string): Promise<Reply> };
