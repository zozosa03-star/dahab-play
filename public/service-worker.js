const CACHE_NAME = "dahab-play-shell-v88";
const APP_SHELL = [
  "/",
  "/index.html",
  "/style.css?v=20261206-emerald-core-2",
  "/prayer.css?v=20261201-prayer-1",
  "/prayer.js?v=20261202-settings-controls-1",
  "/cloud-config.js?v=1",
  "/app.js?v=20261206-full-catalog-1",
  "/developer.html",
  "/terms.html",
  "/faq.html",
  "/official-app-catalog.json",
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

  // Cache only the public store shell, never authenticated/admin page navigations.
  if (request.mode === "navigate") {
    if (url.pathname !== "/" && url.pathname !== "/index.html") return;

    const refreshShell = fetch(request)
      .then((response) => {
        if (response.ok && response.type !== "opaque") {
          const copy = response.clone();
          return caches.open(CACHE_NAME).then((cache) => cache.put("/", copy)).then(() => response);
        }
        return response;
      })
      .catch(() => null);

    event.waitUntil(refreshShell.then(() => {}));
    event.respondWith((async () => {
      const cached = await caches.match("/");
      if (cached) return cached;
      return (await refreshShell) || (await caches.match("/index.html"));
    })());
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
