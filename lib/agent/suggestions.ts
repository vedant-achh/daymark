import type { Lang } from "../engine/types.ts";
import { type MessageKey, t } from "../i18n.ts";
import { MAX_REOPENS } from "./config.ts";
import type { Mode } from "./config.ts";
import type { Slot } from "./turns.ts";

const SETS = {
  home: ["agentChatSuggestHome1", "agentChatSuggestHome2", "agentChatSuggestHome3"],
  log: ["agentChatSuggestLog1", "agentChatSuggestLog2", "agentChatSuggestLog3"],
  employers: ["agentChatSuggestEmployers1", "agentChatSuggestEmployers2", "agentChatSuggestEmployers3"],
} as const satisfies Record<string, readonly [MessageKey, MessageKey, MessageKey]>;

// Three things worth asking on this screen (a path), none of them an answer. Any other screen gets the home set.
export function suggestionsFor(screen: string, lang: Lang): [string, string, string] {
  const set = screen.startsWith("/log") ? SETS.log : screen.startsWith("/employer") ? SETS.employers : SETS.home;
  return [t(lang, set[0]), t(lang, set[1]), t(lang, set[2])];
}

// The noisy-site chip (spec 7.6): voice only, for the current card, once a loud site has made the worker hear it twice or
// swallowed their words for the 8 seconds. A kind that is tap only keeps no words, and a saved or gone card needs none.
// Its action is a switch to chat. The label is never sent to the agent.
export function noisyChip(slot: Slot | null, mode: Mode): { label: MessageKey; action: { type: "switch"; to: "chat" } } | null {
  if (mode !== "voice" || slot === null || slot.state === "saved" || slot.state === "gone") return null;
  const noisy = slot.reopens >= MAX_REOPENS || (slot.state === "tap_only" && slot.heard.length > 0);
  return noisy ? { label: "agentChatNoisy", action: { type: "switch", to: "chat" } } : null;
}
