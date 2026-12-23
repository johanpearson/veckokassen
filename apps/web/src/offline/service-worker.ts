export {};
declare const self: ServiceWorkerGlobalScope;
/** Filled in by the build, see vite.config.ts. */
declare const APP_FILES: string[];
/** The HTML. Fetched on its own it could be the old version, because GitHub's network keeps it for ten minutes. */
declare const APP_PAGE: string;
declare const APP_VERSION: string;

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const cachePrefix = "veckokassen-app-";
const cacheName = cachePrefix + APP_VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(APP_FILES)));
  // Otherwise the new version waits until every page is closed. Open pages are not reloaded.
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
  // Every address in the app is the same page.
  if (request.mode === "navigate") {
    event.respondWith(new Response(APP_PAGE, { headers: { "content-type": "text/html; charset=utf-8" } }));
    return;
  }
  event.respondWith(caches.match(request, { cacheName }).then((saved) => saved ?? fetch(request)));
});
