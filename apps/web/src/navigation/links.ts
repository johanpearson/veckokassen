import { askFirst, goTo } from "./navigation";

/** Links to other sites, to a new tab and so on are left to the browser. */
function appLinkFor(event: MouseEvent): HTMLAnchorElement | undefined {
  if ([event.ctrlKey, event.metaKey, event.shiftKey, event.altKey].includes(true)) return undefined;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  return link?.origin === location.origin && !link.target ? link : undefined;
}

/** Ordinary links change the screen without loading the app again. Only the tabs are in a nav. */
document.addEventListener("click", (event) => {
  const link = appLinkFor(event);
  if (!link) return;
  event.preventDefault();
  askFirst(() => goTo({ path: link.pathname, isTab: link.closest("nav") !== null }));
});

/** From a pressed notice, see offline/service-worker.ts. */
navigator.serviceWorker?.addEventListener("message", () => askFirst(() => goTo({ path: import.meta.env.BASE_URL, isTab: true })));
