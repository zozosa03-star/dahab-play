const CACHE_NAME = "dahab-play-shell-v53";
const APP_SHELL = [
  "/",
  "/index.html",
  "/style.css?v=20261201-compact-first-screen-1",
  "/prayer.css?v=20261201-prayer-1",
  "/prayer.js?v=20261201-prayer-1",
  "/app.js?v=20261201-wallet-fix-2",
  "/developer.html",
  "/terms.html",
  "/privacy.html",
  "/rights.html",
  "/licenses.html",
  "/contact.html",
  "/contact.js?v=20261130-1",
  "/manifest.webmanifest",
  "/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.endsWith(".apk") || url.pathname.includes("/download")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          }
          return response;
        })
        .catch(() => caches.match("/")
          .then((cached) => cached || caches.match("/index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
