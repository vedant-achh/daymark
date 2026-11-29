"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { type Kept, kept, STORAGE_KEY, type Store } from "./outbox.ts";

// The browser's side of the outbox: the store the app writes to, and hooks that follow it and the network.

const CHANGED = "daymark:outbox";

// localStorage, telling this window when a write lands. Other tabs reach it through `storage`.
export const outboxStore: Store = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(CHANGED));
  },
};

// Told after an entry is kept, so the sender tries at once when the browser thinks the network is up.
const KEPT = "daymark:kept";
export const announceKept = (): void => {
  window.dispatchEvent(new Event(KEPT));
};
export const onKept = (run: () => void): (() => void) => {
  window.addEventListener(KEPT, run);
  return () => window.removeEventListener(KEPT, run);
};

// The worker's mark (the layout hashes the worker's id), which keeps one worker's items from another's.
export const MarkContext = createContext<string | null>(null);
export const useMark = (): string | null => useContext(MarkContext);

const subscribeStorage = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
};
const rawKept = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};

// This worker's kept items, as they stand. Empty on the server and while storage can't be read.
export function useKept(mark: string | null): Kept[] {
  const raw = useSyncExternalStore(subscribeStorage, rawKept, () => "");
  return useMemo(() => (mark === null ? [] : kept({ getItem: () => raw || null, setItem: () => {} }, mark)), [raw, mark]);
}

const subscribeOnline = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

// Whether the browser thinks it has a network. A browser that says yes can still fail a request.
export const useOnline = (): boolean => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
