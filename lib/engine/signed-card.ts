import { createHmac, timingSafeEqual } from "node:crypto";
import type { AgentCard } from "../agent/turns.ts";
import { sha256Hex } from "./hash.ts";
import { canonical } from "./text.ts";
import { isPlainObject } from "./validate.ts";

// Setting and profile cards are signed tokens, not rows: saving the same value twice changes nothing, so a token needs
// no row and no migration. `v1.<base64url of the card and its expiry>.<base64url HMAC-SHA256 of the first two parts>`.
export type SignedKind = "setting" | "profile";
type Signed = { kind: SignedKind; payload: Record<string, string>; text: string; say: string; numbers: number[] };

const LIFETIME_MS = 15 * 60 * 1000;

// What the worker saw: the hash of a card covers its kind, value and words, so a different value is a different hash.
export const cardHash = (c: Pick<Signed, "kind" | "payload" | "text" | "say">): string =>
  sha256Hex(canonical({ kind: c.kind, payload: c.payload, text: c.text, say: c.say }));

const sign = (body: string, secret: string): string => createHmac("sha256", secret).update(`v1.${body}`).digest("base64url");

export function signCard(c: Signed & { workerId: string }, opts: { now: Date; secret: string }): AgentCard {
  const { workerId, ...card } = c;
  const body = Buffer.from(JSON.stringify({ ...card, w: workerId, exp: opts.now.getTime() + LIFETIME_MS })).toString("base64url");
  return { id: `v1.${body}.${sign(body, opts.secret)}`, kind: card.kind, say: card.say, text: card.text, numbers: card.numbers,
    hash: cardHash(card) };
}

const isKind = (value: unknown): value is SignedKind => value === "setting" || value === "profile";
const isNumbers = (value: unknown): value is number[] => Array.isArray(value) && value.every((n) => typeof n === "number" && Number.isFinite(n));

// The card a token holds, or null for a bad signature, another worker's card, a passed expiry or a body of the wrong shape.
export function openCard(id: string, workerId: string, opts: { now: Date; secret: string }): Signed | null {
  const [version, body, sig, ...rest] = id.split(".");
  if (version !== "v1" || body === undefined || sig === undefined || rest.length > 0) return null;
  const want = Buffer.from(sign(body, opts.secret));
  const got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  // The signature says this server wrote the body, so the checks here are for a token from an older shape.
  if (!isPlainObject(parsed) || parsed.w !== workerId || typeof parsed.exp !== "number" || parsed.exp <= opts.now.getTime()) return null;
  const { kind, payload, text, say, numbers } = parsed;
  if (!isKind(kind) || !isPlainObject(payload) || typeof text !== "string" || typeof say !== "string" || !isNumbers(numbers)) return null;
  const strings = Object.entries(payload).flatMap(([k, v]) => (typeof v === "string" ? [[k, v] as const] : []));
  if (strings.length !== Object.keys(payload).length) return null;
  return { kind, payload: Object.fromEntries(strings), text, say, numbers };
}
