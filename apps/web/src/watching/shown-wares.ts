import type { WatchedOffer } from "@veckokassen/domain";
import { stateOf } from "../stores/state-of";
import type { Link, WareLinks } from "../stores/ware-links";
import type { StoreOffers } from "./store-offers";
import type { WatchedWare } from "./watched-wares";

/** Why there is no offer to show. */
export type Status = "notSearched" | "missing" | "notLinked" | "noOffer";

export interface ShownWare extends WatchedWare, WareLinks {
  readonly offers: readonly { readonly store: StoreOffers["store"]; readonly offer: WatchedOffer }[];
  readonly isSearched: boolean;
  readonly status: Status;
}

const isMissing = ({ product, isReviewed, hits }: Link) => !product && (isReviewed || hits.length === 0);

function statusOf(links: readonly Link[], isSearched: boolean): Status {
  if (!isSearched) return "notSearched";
  if (links.every(isMissing)) return "missing";
  return stateOf(links) === "done" ? "noOffer" : "notLinked";
}

/** What the household watches, with what each of its stores has. What is on offer goes first. */
export const shownWares = (watched: readonly WatchedWare[], { wares, stores, offers }: { readonly wares: readonly WareLinks[]; readonly stores: number; readonly offers: readonly StoreOffers[] }): ShownWare[] =>
  watched
    .map((each): ShownWare => {
      const links = wares.find(({ ware }) => ware === each.ware)?.links ?? [];
      const isSearched = links.length >= stores;
      const inStores = offers.flatMap(({ store, offers: all }) => all.filter(({ ware }) => ware === each.ware).map((offer) => ({ store, offer })));
      return { ...each, links, offers: inStores, isSearched, status: statusOf(links, isSearched) };
    })
    .toSorted((a, b) => Number(b.offers.length > 0) - Number(a.offers.length > 0));
