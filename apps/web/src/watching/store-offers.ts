import { type WatchedOffer, type WatchedPrice, watchedOffers } from "@veckokassen/domain";
import { answerOf, supabase } from "../account/supabase";
import type { Store } from "../stores/store";

/** What the household watches and can get at a lower price in one of its stores today. */
export interface StoreOffers {
  readonly store: Pick<Store, "chain" | "storeId" | "name">;
  readonly offers: readonly WatchedOffer[];
}

interface Answer extends Pick<Store, "chain" | "storeId" | "name" | "hasCard"> {
  readonly offers: readonly WatchedPrice[];
}

/** Only the stores that have any. undefined when we can't reach them. */
export async function loadOffers(): Promise<StoreOffers[] | undefined> {
  const stores = await answerOf<Answer[] | null>(supabase.rpc("watched_offers"));
  return stores?.map(({ offers, hasCard, ...store }) => ({ store, offers: watchedOffers(offers, { hasCard }) })).filter(({ offers }) => offers.length > 0);
}
