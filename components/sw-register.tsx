"use client";

import { useEffect } from "react";

// Registers the service worker in production only, so a dev server never serves a stale page from a cache.
export function SwRegister(): null {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Without a worker the app still works online. Nothing to tell the worker.
    });
  }, []);
  return null;
}
