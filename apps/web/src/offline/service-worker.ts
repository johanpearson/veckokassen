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
  // shortcut: works while all code but the styleguide and own-reader.ts is in one file, keep the old files too before splitting the app itself.
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const deleteOld = async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(old.map((name) => caches.delete(name)));
  };
  event.waitUntil(deleteOld());
});

/** From supabase/functions/skicka-notiser and meddela-listan. Only the latter has a listId, which is null for Mat. */
self.addEventListener("push", (event) => {
  const { title, body, listId } = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(title, { body, data: { listId }, lang: "sv", icon: "icon-192.png" }));
});

/** The app goes there by itself when it is already open, so that nothing the person has written is lost. See navigation/links.ts. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const listId: string | null | undefined = event.notification.data?.listId;
  const openApp = async () => {
    const open = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(({ url }) => url.startsWith(self.registration.scope));
    // Without the question mark the app would open on the tab that the person has chosen.
    if (!open) return self.clients.openWindow(`${self.registration.scope}?${listId === undefined ? "notis" : `lista=${listId ?? ""}`}`);
    open.postMessage({ listId });
    return open.focus();
  };
  event.waitUntil(openApp());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  // Every address in the app is the same page.
  if (request.mode === "navigate") {
    event.respondWith(new Response(APP_PAGE, { headers: { "content-type": "text/html; charset=utf-8" } }));
    return;
  }
  // The app's files, or the reader that own-reader.ts has saved.
  event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
});
