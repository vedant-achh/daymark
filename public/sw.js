// Daymark's service worker, written by hand. It does three things and leaves everything else to the network.
//
// 1. A navigation outside /api/ goes network first. Each 200 is stored in the current cache, and a failed network
//    falls back to the stored copy.
// 2. /_next/static/* goes cache first. Only 200s are stored.
// 3. Anything else goes to the network untouched: /api/*, RSC fetches (they are not navigations), anything that isn't
//    a GET, and other origins.
//
// The cache name comes from the build id in the URL the register uses (`/sw.js?v=<build id>`), so each deploy gets a
// new cache and `activate` drops the old ones.
//
// Step 3's check of Next's header, settled from the docs and not by a running server: the root layout calls
// connection(), so every page renders per request and Next sends `Cache-Control: private, no-cache, no-store,
// max-age=0, must-revalidate` on it. A navigation is therefore stored although it says no-store. That is safe
// because clearOfflineCopies() runs in the demo switch, restore, delete and first-run clients before they change the
// worker, and OfflineGuard clears on a page load whose worker mark differs from the stored one. Every other no-store
// response is skipped.

const CACHE = `dm-${new URLSearchParams(self.location.search).get("v") ?? "dev"}`;
const NETWORK_TIMEOUT_MS = 4000;
// The app's icons are the same for everyone and change only with a deploy, which names a new cache.
const ICONS = /^\/(icon-192\.png|icon-512\.png|icon-maskable-512\.png|apple-touch-icon\.png|icon\.svg)$/;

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

// A slow network loses to the stored copy after NETWORK_TIMEOUT_MS. With no stored copy the network is still awaited.
async function networkFirst(event) {
  const { request } = event;
  const network = fetch(request);
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("slow network")), NETWORK_TIMEOUT_MS);
  });
  try {
    const response = await Promise.race([network, deadline]);
    if (response.status === 200) event.waitUntil(store(request, response.clone()));
    return response;
  } catch {
    const stored = await caches.match(request);
    return stored ?? network;
  } finally {
    clearTimeout(timer);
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
  } else if (url.pathname.startsWith("/_next/static/") || ICONS.test(url.pathname)) {
    event.respondWith(cacheFirst(event));
  }
});
