import { showList } from "../shopping/phone-list";
import { thisWeek } from "../week/iso-week";
import { shoppingUrl } from "../week/week-url";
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

/** null is Mat. One that is gone shows Mat too, see use-own-lists.ts. */
function openList(listId: string | null) {
  showList(listId ?? undefined);
  goTo({ path: shoppingUrl(thisWeek()), isTab: true });
}

/** From a pressed notice, see offline/service-worker.ts. Without a listId it is about offers, which are on Hem. */
navigator.serviceWorker?.addEventListener("message", ({ data: { listId } }: MessageEvent<{ readonly listId?: string | null }>) =>
  askFirst(() => (listId === undefined ? goTo({ path: import.meta.env.BASE_URL, isTab: true }) : openList(listId))),
);

/** The same when the notice opened the app. */
const askedList = new URLSearchParams(location.search).get("lista");
if (askedList !== null) {
  // Or Hem would open the list again after a reload.
  history.replaceState(history.state, "", location.pathname);
  openList(askedList || null);
}
