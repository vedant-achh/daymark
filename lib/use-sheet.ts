"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const named = (name: string) => new URLSearchParams(window.location.search).get("sheet") === name;

// A sheet that the phone's Back closes. Opening it adds a history entry, ?sheet=<name>, so Back closes the sheet
// before it leaves the screen. Closing it any other way (Close, Escape, the scrim or a swipe) goes back over that
// entry, so the next Back neither opens it again nor lands on the same screen twice. The open state is kept here as
// well as in the URL, so a swipe closes the sheet at once rather than when the URL catches up.
export function useSheet(name: string): { open: boolean; onOpenChange: (open: boolean) => void } {
  const [open, setOpen] = useState(useSearchParams().get("sheet") === name);
  useEffect(() => {
    const follow = () => setOpen(named(name));
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, [name]);
  const onOpenChange = (next: boolean) => {
    if (next === open) return;
    setOpen(next);
    if (next) {
      const search = new URLSearchParams(window.location.search);
      search.set("sheet", name);
      window.history.pushState(null, "", `?${search.toString()}`);
    } else if (named(name)) {
      // ponytail: a page opened straight on ?sheet= has no entry of ours behind it, so this leaves the page. Replace
      // the URL instead once something links straight to a sheet.
      window.history.back();
    }
  };
  return { open, onOpenChange };
}
