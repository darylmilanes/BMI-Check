
const CACHE_NAME = "weight-bmi-tracker-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Install and cache the app shell
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await cache.addAll(APP_SHELL);

    await self.skipWaiting();
  })());
});

// Activate the new service worker
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith("weight-bmi-tracker-") &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// Handle requests and cache Firebase SDK modules
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Use cached resources first
    const cached = await cache.match(request);

    if (cached) return cached;

    try {
      const response = await fetch(request);

      // Cache successful app and Firebase CDN resources
      if (
        response &&
        response.ok &&
        (response.type === "basic" || response.type === "cors")
      ) {
        cache.put(request, response.clone()).catch(() => {});
      }

      return response;

    } catch (error) {

      // Show cached app if navigation occurs offline
      if (request.mode === "navigate") {
        return (
          await cache.match("./index.html")
        ) || Response.error();
      }

      throw error;
    }
  })());
});
