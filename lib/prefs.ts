// The reader's own settings, kept in one cookie. The value is versioned: `1.<size>.<0|1>`, then `.<hide><roman>` (two 0|1
// digits) only when either is on, so a cookie written before those two existed still reads.
export const PREFS_COOKIE = { name: "dm_p", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 365 * 24 * 60 * 60 } as const;

// hide: rupee figures show as ₹ ••• until tapped. roman: Hindi screens read in Roman letters (hi-Latn).
export type Prefs = { size: 100 | 125 | 150 | 200; aloud: boolean; hide: boolean; roman: boolean };
export const DEFAULT_PREFS: Prefs = { size: 100, aloud: true, hide: false, roman: false };

export const SIZES: readonly Prefs["size"][] = [100, 125, 150, 200];

// Anything that isn't a good version-1 value gives the defaults.
export function parsePrefs(value: string | undefined): Prefs {
  const match = /^1\.(\d+)\.([01])(?:\.([01])([01]))?$/.exec(value ?? "");
  const size = SIZES.find((s) => s === Number(match?.[1]));
  return match && size ? { size, aloud: match[2] === "1", hide: match[3] === "1", roman: match[4] === "1" } : DEFAULT_PREFS;
}

export function formatPrefs(p: Prefs): string {
  return `1.${p.size}.${p.aloud ? 1 : 0}${p.hide || p.roman ? `.${p.hide ? 1 : 0}${p.roman ? 1 : 0}` : ""}`;
}
