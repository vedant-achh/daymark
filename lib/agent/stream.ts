import { QUIET_END_S } from "./config.ts";

// Seconds into the worker's silent turn when ElevenLabs' turn timeout makes the agent ask once if they are still there.
export const STILL_THERE_S = QUIET_END_S / 2;

// When the quiet clock starts after the agent has finished speaking. Only the worker's activity resets it, so the agent's
// own question to a silent worker (no reply is pending, and the clock is already into its countdown) leaves it alone.
// Anything else, a reply to the worker or the agent's first words, starts it from now.
export function activityAfterAgentSpeech(a: { now: number; lastActivity: number; replyToWorker: boolean }): number {
  return !a.replyToWorker && a.now - a.lastActivity >= STILL_THERE_S * 1000 ? a.lastActivity : a.now;
}

// What a chat reply shows while it streams: up to its last whitespace, so a word is never split and an Indic conjunct or
// joined Perso-Arabic letters stay whole. A finished reply shows whole.
export function shownWords(text: string, done: boolean): string {
  if (done) return text;
  const at = text.search(/\s\S*$/);
  return at === -1 ? "" : text.slice(0, at);
}
