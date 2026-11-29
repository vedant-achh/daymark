// The app lock (pain point 16): a 4 digit PIN kept on this phone only. Only a salted PBKDF2 hash is stored in
// localStorage, never the PIN, and the server is not involved, so it is a per-device lock against a borrowed phone, not
// protection against someone with the phone's storage in hand. Browser only.
//
// States: "open" (no PIN, or unlocked this page load), "pin" (asks for the PIN) and "code" (the PIN was cleared with
// "clear this phone's lock", and the record stays closed until the restore code is typed). A reload locks again.

const KEY = "dm_lock";
const GATE = "dm_gate";
const HINT = "dm_lk"; // a plain cookie the server reads, so a locked phone's first paint doesn't show the record
export const RELOCK_AFTER_MS = 5 * 60 * 1000;
const ITERATIONS = 150_000;

export type LockMode = "open" | "pin" | "code";

let unlocked = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function subscribeLock(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

const hint = (on: boolean) => {
  document.cookie = `${HINT}=${on ? "1" : ""}; path=/; max-age=${on ? 365 * 24 * 60 * 60 : 0}; samesite=lax`;
};

export const hasPin = (): boolean => read(KEY) !== null;

export function lockMode(): LockMode {
  if (read(GATE) !== null) return "code";
  return hasPin() && !unlocked ? "pin" : "open";
}

const hex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(text.match(/../g) ?? [], (h) => parseInt(h, 16));

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256)));
}

// Keeps a salted hash of the PIN. False when the phone won't keep it, and then there is no lock.
export async function setPin(pin: string): Promise<boolean> {
  if (!/^\d{4}$/.test(pin)) return false;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const stored = JSON.stringify({ v: 1, iter: ITERATIONS, salt: hex(salt), hash: await derive(pin, salt, ITERATIONS) });
  if (!write(KEY, stored)) return false;
  hint(true);
  unlocked = true; // the worker just set it, so the screen they are on stays open
  emit();
  return true;
}

export async function checkPin(pin: string): Promise<boolean> {
  try {
    const saved = JSON.parse(read(KEY) ?? "null") as { iter: number; salt: string; hash: string } | null;
    if (!saved || !/^\d{4}$/.test(pin)) return false;
    return (await derive(pin, unhex(saved.salt), saved.iter)) === saved.hash;
  } catch {
    return false;
  }
}

export function unlock(): void {
  unlocked = true;
  emit();
}

// The app came back after RELOCK_AFTER_MS hidden.
export function relock(): void {
  if (!hasPin()) return;
  unlocked = false;
  emit();
}

// Turns the lock off from Settings, where the app is already open.
export function removePin(): void {
  write(KEY, null);
  if (read(GATE) === null) hint(false);
  emit();
}

// "Clear this phone's lock": the PIN goes, and the record stays closed until the restore code is typed.
export function clearToCode(): void {
  write(KEY, null);
  write(GATE, "1");
  hint(true);
  unlocked = false;
  emit();
}

// The restore code matched, or there is none to match: the record opens.
export function releaseGate(): void {
  write(GATE, null);
  hint(hasPin());
  unlocked = true;
  emit();
}

// What the server answers to a typed restore code: "yes" opens, "no" is wrong, "none" means no code exists to check.
export async function verifyCode(code: string): Promise<"yes" | "no" | "none" | "failed"> {
  const response = await fetch("/api/lock/verify", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }),
  }).catch(() => null);
  if (!response) return "failed";
  if (response.status === 204) return "yes";
  if (response.status === 409) return "none";
  return response.status === 422 ? "no" : "failed";
}
