// Daymark's service worker, written by hand. It does three things and leaves everything else to the network.
//
// 1. A navigation outside /api/ goes network first. Each 200 is stored in the current cache, and a failed network
//    falls back to the stored copy.
// 2. /_next/static/* goes cache first. Only 200s are stored.
// 3. Anything else goes to the network untouched: /api/*, RSC fetches (they are not navigations), anything that isn't
//    a GET, and other origins.
//
// Step 3's check of Next's header, settled from the docs and not by a running server: the root layout calls
// connection(), so every page renders per request and Next sends `Cache-Control: private, no-cache, no-store,
// max-age=0, must-revalidate` on it. A navigation is therefore stored although it says no-store. That is safe
// because OfflineGuard clears every cache whenever the worker behind the cookie changes (demo switch, visitor copy,
// first run, delete), so one worker's page never opens as another's. Every other no-store response is skipped.

const CACHE = "dm-v1";

self.addEventListener("install", () => {
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

const noStore = (response) => /no-store/i.test(response.headers.get("Cache-Control") ?? "");

async function store(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}

async function networkFirst(event) {
  const { request } = event;
  try {
    const response = await fetch(request);
    if (response.status === 200) event.waitUntil(store(request, response.clone()));
    return response;
  } catch (error) {
    const stored = await caches.match(request);
    if (stored) return stored;
    throw error;
  }
}

async function cacheFirst(event) {
  const { request } = event;
  const stored = await caches.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  if (response.status === 200 && !noStore(response)) event.waitUntil(store(request, response.clone()));
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(event));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(event));
  }
});
