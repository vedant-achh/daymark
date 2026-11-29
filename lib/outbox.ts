import { daysBetween } from "./engine/dates.ts";
import { LATE_AFTER_DAYS } from "./engine/types.ts";
import type { CardInput, Problem } from "./engine/validate.ts";

// Hand entries made with no signal, kept on the phone until the network returns. Each one is a card's input and the
// key the server knows it by, so a resend never makes a second card. The store is passed in: localStorage in the app,
// a plain object in anything else. Every read and write is guarded, since storage can be full, blocked or gone.
export type Store = Pick<Storage, "getItem" | "setItem">;

export type Kept = { clientKey: string; mark: string; input: CardInput; keptAt: string; problems?: Problem[] };

export const STORAGE_KEY = "dm_outbox";
// Each worker's own limit, since one phone can hold several workers' entries.
export const MAX_KEPT = 50;
// The stored value is { v, items }. A value in any other shape, such as an older one, reads as empty.
const VERSION = 1;

const isKept = (value: unknown): value is Kept => {
  if (typeof value !== "object" || value === null) return false;
  const k = value as Record<string, unknown>;
  const input = k.input as { items?: unknown } | null | undefined;
  return typeof k.clientKey === "string" && typeof k.mark === "string" && typeof k.keptAt === "string"
    && Array.isArray(input?.items) && (k.problems === undefined || Array.isArray(k.problems));
};

// Everything kept on this phone, whoever it belongs to. Unreadable storage reads as empty.
function all(store: Store): Kept[] {
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw) as { v?: unknown; items?: unknown } | null;
    return parsed?.v === VERSION && Array.isArray(parsed.items) ? parsed.items.filter(isKept) : [];
  } catch {
    return [];
  }
}

function write(store: Store, items: Kept[]): boolean {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify({ v: VERSION, items }));
    return true;
  } catch {
    return false;
  }
}

// Keeps one input. With the clientKey of an item already kept, that item is replaced and keeps its place in the count,
// which is how a fixed item goes up again under the key the server already knows.
export function keep(store: Store, mark: string, input: CardInput, now: Date, clientKey?: string):
  { ok: true; item: Kept } | { ok: false; reason: "full" | "no_storage" } {
  const items = all(store);
  const at = clientKey === undefined ? -1 : items.findIndex((i) => i.clientKey === clientKey && i.mark === mark);
  if (at === -1 && items.filter((i) => i.mark === mark).length >= MAX_KEPT) return { ok: false, reason: "full" };
  const item: Kept = { clientKey: clientKey ?? crypto.randomUUID(), mark, input, keptAt: now.toISOString() };
  const next = at === -1 ? [...items, item] : items.map((old, i) => (i === at ? item : old));
  return write(store, next) ? { ok: true, item } : { ok: false, reason: "no_storage" };
}

// Puts a removed item back exactly as it was, with its key, time and problems, unless its key is kept again already.
export function restore(store: Store, item: Kept): void {
  const items = all(store);
  if (!items.some((i) => i.clientKey === item.clientKey)) write(store, [...items, item]);
}

// Only this worker's items, so a demo switch or a restore never sends one worker's entry as another's.
export const kept = (store: Store, mark: string): Kept[] => all(store).filter((item) => item.mark === mark);

export function drop(store: Store, clientKey: string): void {
  write(store, all(store).filter((item) => item.clientKey !== clientKey));
}

export function setProblems(store: Store, clientKey: string, problems: Problem[]): void {
  write(store, all(store).map((item) => (item.clientKey === clientKey ? { ...item, problems } : item)));
}

// An item kept for more than 7 days is labelled late. The phone's clock is only used for this label, never for the entry.
export const keptLate = (item: Kept, now: Date): boolean =>
  daysBetween(item.keptAt.slice(0, 10), now.toISOString().slice(0, 10)) > LATE_AFTER_DAYS;
