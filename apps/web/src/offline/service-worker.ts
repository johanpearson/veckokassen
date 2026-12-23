export {};
declare const self: ServiceWorkerGlobalScope;
/** Filled in by the build, see vite.config.ts. */
declare const APP_FILES: string[];
declare const APP_VERSION: string;

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const cachePrefix = "veckokassen-app-";
const cacheName = cachePrefix + APP_VERSION;

self.addEventListener("install", (event) => {
  // The query gets past the HTTP caches, which could otherwise mix files from two versions.
  const urls = APP_FILES.map((file) => `${file}?${APP_VERSION}`);
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(urls)));
  // Take over from the old version even if the app is never closed. Open pages are not reloaded.
  // shortcut: works while all code is in one file, keep the old files too before splitting the code.
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const deleteOld = async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(old.map((name) => caches.delete(name)));
  };
  event.waitUntil(deleteOld());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const answer = async () => {
    const cache = await caches.open(cacheName);
    // Every address in the app is the same page.
    const saved = await cache.match(request.mode === "navigate" ? "index.html" : request, { ignoreSearch: true });
    return saved ?? fetch(request);
  };
  event.respondWith(answer());
});
