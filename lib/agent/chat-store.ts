import type { AgentCard } from "./turns.ts";

// What the chat keeps on the phone for the day, and the line that carries a conversation across a switch of mode.
export type StoredMessage = { role: "worker" | "agent"; text: string; at: number };
export type Turn = Pick<StoredMessage, "role" | "text">;

const TURNS_KEPT = 6;
const TURN_CHARS = 240;
const STORED_MAX = 40;

const istDay = (at: number | Date): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(at);

// One "Context update:" line for the agent after Talk and Type swap: the last six turns and the card that still takes the
// worker's words. The turns are the worker's and the agent's text, so each goes in quotes as data. Empty when there is
// nothing to carry.
export function handoffLine(turns: Turn[], open: AgentCard | null): string {
  const said = turns.slice(-TURNS_KEPT).map((turn) => `${turn.role} ${JSON.stringify(turn.text.replace(/\s+/g, " ").trim().slice(0, TURN_CHARS))}`);
  if (said.length === 0 && open === null) return "";
  const parts = [`Context update: the worker switched how they talk to you.`];
  if (said.length > 0) parts.push(`Last turns: ${said.join("; ")}.`);
  if (open) parts.push(`The card still open is ${open.id}, read back as ${JSON.stringify(open.say)}. The worker's next words answer it.`);
  return parts.join(" ");
}

// Only today's messages, by the Asia/Kolkata date.
export function keepToday(messages: StoredMessage[], now: Date): StoredMessage[] {
  const today = istDay(now);
  return messages.filter((message) => istDay(message.at) === today);
}

const isStored = (value: unknown): value is StoredMessage => {
  const m = value as Partial<StoredMessage> | null;
  return typeof m === "object" && m !== null && (m.role === "worker" || m.role === "agent") && typeof m.text === "string" && typeof m.at === "number";
};

// A key in localStorage, in try/catch: private windows and cleared data can make it throw. The chat then starts empty.
export function recallToday(key: string, now: Date): StoredMessage[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? keepToday(parsed.filter(isStored), now) : [];
  } catch {
    return [];
  }
}

export function rememberMessage(key: string, message: StoredMessage): void {
  try {
    const kept = [...recallToday(key, new Date(message.at)), message].slice(-STORED_MAX);
    localStorage.setItem(key, JSON.stringify(kept));
  } catch {
    // Nothing is kept, which is the safe way to fail.
  }
}
