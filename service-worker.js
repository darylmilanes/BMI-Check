
const CACHE_NAME = "weight-bmi-tracker-v2.5.2";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json?v=2.5.2",
  "./icon-192.png?v=2.5.2",
  "./icon-512.png?v=2.5.2",
  "./favicon.ico?v=2.5.2"
];

// Install: cache the main app files.
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// Activate: remove older versions of this app's cache.
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith("weight-bmi-tracker-") &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch: use network first for pages, cache first for local app assets.
self.addEventListener("fetch", event => {
  const request = event.request;

  // Only handle GET requests.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Do not intercept Firebase, Google, or other external requests.
  if (url.origin !== self.location.origin) return;

  // Navigation requests: try the network first.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put("./index.html", copy));
          }

          return response;
        })
        .catch(async () => {
          return (
            await caches.match("./index.html") ||
            await caches.match("./")
          );
        })
    );

    return;
  }

  // Local app assets: serve cached versions first.
  event.respondWith(
    caches.match(request)
      .then(cached => {
        if (cached) return cached;

        return fetch(request).then(response => {
          if (response && response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;
        });
      })
  );
});
