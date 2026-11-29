"use client";

import { useEffect } from "react";

// Registers the service worker in production only, so a dev server never serves a stale page from a cache.
export function SwRegister(): null {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // The build id names the worker's cache, so a new deploy gets a new one (sw.js).
    navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`, { scope: "/", updateViaCache: "none" }).catch(() => {
      // Without a worker the app still works online. Nothing to tell the worker.
    });
  }, []);
  return null;
}
