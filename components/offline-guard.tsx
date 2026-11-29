"use client";

import { useEffect } from "react";
import { clearPhotos } from "@/lib/photos";

const MARK_KEY = "dm_mark";

// Deletes every offline copy and the agent's saved chats. Called by anything that changes the worker on purpose.
export async function clearOfflineCopies(): Promise<void> {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("daymark:agent-chat:")) localStorage.removeItem(key);
    }
  } catch {
    // Storage blocked: no chat was saved to clear.
  }
  // The photos kept on an entry are this worker's too, and stay on this phone only until the worker changes or leaves.
  await clearPhotos();
  if (typeof caches === "undefined") return;
  try {
    await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
  } catch {
    // A browser that won't open its caches holds no copy to clear.
  }
}

// The worker cookie is httpOnly, so the page can't see a change of worker. The layout passes a short hash of the
// worker's id instead. When it differs from the one stored here, the offline copies belong to someone else and go.
export function OfflineGuard({ mark }: { mark: string }): null {
  useEffect(() => {
    void (async () => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(MARK_KEY);
      } catch {
        // Storage blocked: every visit clears, which is the safe side.
      }
      if (stored === mark) return;
      await clearOfflineCopies();
      try {
        localStorage.setItem(MARK_KEY, mark);
      } catch {
        // Nothing to do. The next visit clears again.
      }
    })();
  }, [mark]);
  return null;
}
