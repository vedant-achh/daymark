"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

// Every sheet keeps its open state here, and history holds one entry per open sheet, `?sheet=<name>`, so Back closes
// the top one. Which sheets are open lives only in the URL and in this module; the form's values and the card don't.
// - `want` is what the screen shows, bottom first, and a change to it shows at once. `entries` is what history holds.
//   At the end of each tick `sync` moves history to match, so closes in one tick are one traversal, and a sheet
//   swapped for another replaces its entry.
// - history.go() is asynchronous and two in one tick add up, so one traversal at most is in flight, and its popstate
//   says where history landed.
// - Next's router drops a refresh still in flight when a traversal or a push arrives. So a refresh is owed until a
//   server render lands (`useRendered`), and goes out again whenever history comes to rest.

let want: string[] = [];
let entries: string[] = [];
let moving = false; // a traversal this module started hasn't reached its popstate
let queued = false;
let stale = false;
let holding = false; // a traversal just landed, and Next's own popstate listener may still drop a refresh sent now
let sentAt = 0; // when a refresh last went out: one sync after another must not send the same refresh twice
const RESEND_AFTER_MS = 1500;
let refresh: (() => void) | null = null;

// Sends the owed refresh, unless one went out a moment ago. A push or a traversal drops a refresh in flight, so those
// reset the clock.
function sendRefresh() {
  if (Date.now() - sentAt < RESEND_AFTER_MS) return;
  sentAt = Date.now();
  refresh?.();
}
const listeners = new Set<() => void>();

const sheetInUrl = () => new URLSearchParams(window.location.search).get("sheet");
// Read as the module loads, before a tap can open a sheet and push a param of its own.
const loadedOnSheet = typeof window !== "undefined" && sheetInUrl() !== null;
const urlWith = (name: string | null) => {
  const url = new URL(window.location.href);
  if (name === null) url.searchParams.delete("sheet");
  else url.searchParams.set("sheet", name);
  return url;
};

function change(next: string[]) {
  want = next;
  for (const listener of listeners) listener();
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    sync();
  });
}

function sync() {
  if (moving) return;
  let same = 0;
  while (same < entries.length && entries[same] === want[same]) same += 1;
  const leave = entries.length - same;
  const [first, ...rest] = want.slice(same);
  if (leave > 1 || (leave === 1 && first === undefined)) {
    moving = true;
    sentAt = 0;
    window.history.go(-leave); // the popstate calls sync again for anything still to add
    return;
  }
  const pushing = (first !== undefined && leave === 0) || rest.length > 0;
  if (pushing) sentAt = 0;
  if (first !== undefined) {
    if (leave === 1) window.history.replaceState(null, "", urlWith(first));
    else {
      // A page loaded on `?sheet=` and tapped before it dropped the param: the loaded entry becomes the plain screen
      // first, so Back from the new sheet lands on it.
      if (loadedOnSheet && entries.length === 0 && sheetInUrl() !== null) window.history.replaceState(null, "", urlWith(null));
      window.history.pushState(null, "", urlWith(first));
    }
  }
  for (const name of rest) window.history.pushState(null, "", urlWith(name));
  entries = [...want];
  // A refresh sent just after a push is still in flight when a quick Back leaves the new entry, and Next then loads the
  // whole page again at the URL the refresh was sent from. So a sheet that has just opened leaves the refresh owed, and
  // it goes out once history next comes to rest without a push.
  if (stale && !pushing && !holding) sendRefresh();
}

function onPopState() {
  moving = false;
  sentAt = 0;
  const top = sheetInUrl();
  const at = top === null ? -1 : entries.indexOf(top);
  // Later work waits a task: Next's own popstate listener may run after this one, and its restore would drop a
  // refresh or a push made before it.
  if (top !== null && at === -1) {
    // Forward onto a sheet that has closed: the screen stays as it is, and the entry takes its address.
    setTimeout(() => window.history.replaceState(null, "", urlWith(entries.at(-1) ?? null)), 0);
    return;
  }
  const left = new Set(entries.slice(at + 1));
  entries = entries.slice(0, at + 1);
  // The refresh waits for that task too: one sent from the microtask after this listener would be dropped by Next's
  // restore, and the one after it is the one that lands, so only that one goes out.
  holding = true;
  change(want.filter((name) => !left.has(name)));
  setTimeout(() => {
    holding = false;
    sync();
  }, 0);
}

// The Navigation API, which TypeScript 5.9's DOM types don't declare yet.
type HistoryList = { currentEntry: NavigationHistoryEntry | null; entries: () => NavigationHistoryEntry[] };
const navigationOf = (w: Window & { navigation?: HistoryList }) => w.navigation;

// Whether the entry behind this one is a screen this app opened in this page, so going back stays in the app. A cold
// load, a pasted link or a reload has none, and neither does a browser without the Navigation API.
export function appEntryBehind(): boolean {
  const navigation = navigationOf(window);
  const here = navigation?.currentEntry?.index ?? -1;
  return here > 0 && navigation?.entries()[here - 1]?.sameDocument === true;
}

// A page loaded on `?sheet=` (a reload, a restored tab or a pasted link) opens no sheet and drops the param. After a
// reload this page's own sheet entries sit behind it, back to the same screen with no sheet, so going back to that one
// leaves the screen in history once.
function dropLoadedSheet() {
  // A sheet opened before this ran has pushed its own param, which stays, over the loaded entry `sync` made plain.
  // ponytail: after a reload tapped in that first moment, this page's old sheet entries stay behind the plain one, so
  // Back past it takes a step per old entry. Dropping them then needs a traversal under an open sheet.
  if (!loadedOnSheet || entries.length > 0 || sheetInUrl() === null) return;
  const navigation = navigationOf(window);
  const list = navigation?.entries() ?? [];
  const here = navigation?.currentEntry?.index ?? -1;
  const onThisScreen = (entry: NavigationHistoryEntry | undefined, withSheet: boolean) => {
    const url = entry?.url ? new URL(entry.url) : null;
    return url?.origin === window.location.origin && url.pathname === window.location.pathname
      && url.searchParams.has("sheet") === withSheet;
  };
  let back = 0;
  while (onThisScreen(list[here - back], true)) back += 1;
  if (here >= 0 && onThisScreen(list[here - back], false)) {
    moving = true;
    window.history.go(-back);
    return;
  }
  // ponytail: with no Navigation API a reload looks like a pasted link, so after a reload the screen is in history
  // twice and one Back does nothing visible. A sessionStorage note of this tab's sheet entries would tell the two
  // apart, if a browser that matters lacks the API.
  window.history.replaceState(null, "", urlWith(null));
}

let started = false;
function subscribe(listener: () => void) {
  if (!started) {
    started = true;
    window.addEventListener("popstate", onPopState);
    // Next's router patches pushState and replaceState in its own effect, which runs after this one.
    setTimeout(dropLoadedSheet, 0);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The control that opened each sheet, and the sheet it opened over. Safari doesn't focus a tapped button, so focus
// can't be left to the browser to remember.
const openers = new Map<string, { opener: HTMLElement | null; below: string | undefined }>();

// A sheet shown again by code, with no control behind it (a card Undo brings back), keeps where it first came from.
function show(name: string, opener: HTMLElement | null) {
  if (want.includes(name)) return;
  if (opener !== null || !openers.has(name)) openers.set(name, { opener, below: want.at(-1) });
  change([...want, name]);
}

// Closing a sheet closes every sheet above it too.
function close(name: string) {
  const at = want.indexOf(name);
  if (at !== -1) change(want.slice(0, at));
}

// Where focus goes when a sheet closes: its opener, or, when the sheet it opened over has closed too, that one's.
function focusFor(name: string): HTMLElement | true {
  const how = openers.get(name);
  if (how?.below !== undefined && !want.includes(how.below)) return focusFor(how.below);
  return how?.opener?.isConnected ? how.opener : true;
}

export type Sheet = {
  open: boolean;
  show: (opener: HTMLElement | null) => void;
  onOpenChange: (open: boolean, details?: { trigger: Element | undefined }) => void;
  // For the popup's finalFocus.
  finalFocus: () => HTMLElement | true;
};

export function useSheet(name: string): Sheet {
  const open = useSyncExternalStore(subscribe, () => want.includes(name), () => false);
  return {
    open,
    show: (opener) => show(name, opener),
    onOpenChange: (next, details) => {
      if (!next) close(name);
      else show(name, details?.trigger instanceof HTMLElement ? details.trigger : null);
    },
    finalFocus: () => focusFor(name),
  };
}

// The record changed: Home and the dock need a fresh server render.
export function useRefresh(): () => void {
  const router = useRouter();
  const onStart = usePathname() === "/start";
  return () => {
    // The first run is its own screen and ends with a replace to Home, which renders fresh. A refresh here would be
    // answered with /start's redirect Home (the record is no longer empty) and tear the run down before the restore code.
    if (onStart) return;
    refresh = router.refresh;
    stale = true;
    if (!moving && !queued && !holding) {
      sentAt = Date.now();
      router.refresh();
    }
  };
}

// A server render landed. Takes a value each server render makes new, such as an object prop from a server component.
export function useRendered(render: unknown) {
  useEffect(() => {
    stale = false;
  }, [render]);
}
