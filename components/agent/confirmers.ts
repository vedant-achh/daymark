import { cards } from "@/components/card-flow";
import { answersOf, forgetForm } from "@/lib/agent/board-tools";
import type { Reply } from "@/lib/agent/card-tools";
import type { CardKind, Mode } from "@/lib/agent/config";
import type { Answer } from "@/lib/engine/answer";
import type { Lang } from "@/lib/engine/types";

// What a yes to each kind of card saves through. An entry card saves through the tick's own confirm.
export type ConfirmOptions = { mode?: Mode; lang?: Lang };
export type Confirmer = (cardId: string, hash: string, answer?: Answer, options?: ConfirmOptions) => Promise<Reply>;

// Tells the conversation and the card row how a statement card ended, as the entry cards' routes do through card-flow.
export const settle = (id: string, status: "saved" | "crossed"): void =>
  void window.dispatchEvent(new CustomEvent("daymark:card", { detail: { id, status } }));

// The form, declaration, consent and delete cards confirm through the board route, which works the card out again and
// compares its hash. A card that changed since it was read comes back as `crossed`, so the agent makes a fresh one.
const statement = (kind: "form" | "declaration" | "consent" | "delete"): Confirmer => async (cardId, hash, answer, options) => {
  let reply: Reply;
  try {
    const res = await fetch("/api/tools/board/confirm", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, cardId, hash, answer, answers: answersOf(cardId), ...options }) });
    reply = { status: res.status, data: (await res.json()) as Record<string, unknown> }; // our own route's answer
  } catch {
    return null;
  }
  if (reply.status === 200) {
    if (kind === "form") forgetForm(cardId);
    settle(cardId, "saved");
  } else if (reply.status === 409 && reply.data.reason === "changed") {
    return { status: 409, data: { reason: "crossed" } };
  }
  return reply;
};

// The first run's profile card. Its route answers in the card routes' shape, and a save is told to the window like any other.
// A setting card confirms the same way, through the settings route.
const signedCard = (path: string): Confirmer => async (cardId, hash, answer) => {
  const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ cardId, hash, answer }) }).catch(() => null);
  if (response === null) return null;
  const data: unknown = await response.json().catch(() => ({}));
  if (response.status === 200) settle(cardId, "saved");
  return { status: response.status, data: typeof data === "object" && data !== null ? data : {} } as Reply; // this app's own route
};

export const confirmers: Partial<Record<CardKind, Confirmer>> = {
  entry: cards.confirm,
  profile: signedCard("/api/start/confirm"),
  setting: signedCard("/api/settings/confirm"),
  form: statement("form"),
  declaration: statement("declaration"),
  consent: statement("consent"),
  delete: statement("delete"),
};
