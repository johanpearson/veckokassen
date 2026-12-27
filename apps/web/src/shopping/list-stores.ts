import type { StoreWithPrices } from "@veckokassen/domain";
import type { StoreKey } from "@veckokassen/price-sources";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

/** A store that the household compares, with its prices for the wares that were asked for. */
export interface ListStore extends StoreKey, StoreWithPrices {
  readonly name: string;
  /** The household has chosen it for the week. */
  readonly isForWeek: boolean;
}

/** What the household has corrected without a store. chain and storeId tell it from a store. */
export interface WithoutStore extends StoreWithPrices {
  readonly chain?: undefined;
  readonly storeId?: undefined;
}

/** Whose prices are shown. */
export type PriceSource = ListStore | WithoutStore;

export interface ListPrices {
  readonly stores: readonly ListStore[];
  /** Phones can have lists from before it existed. */
  readonly withoutStore?: WithoutStore | undefined;
}

interface Asked {
  /** Also the prices of everything else that the household has searched, for when the recipes are not known yet. */
  readonly withSearched?: boolean;
}

/** No stores when the database refused them, since nobody knows which of their prices still hold. What the household has paid holds until it is changed, so without an answer about that the phone keeps what it has. */
export async function loadListPrices(week: string, wares: readonly string[], { withSearched = false }: Asked = {}): Promise<ListPrices | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const limit = timeLimit();
  const [inStores, paid] = await Promise.all([
    orAfter(15, undefined, supabase.rpc("prices_for_list", { week, wares, with_searched: withSearched }).abortSignal(limit)),
    orAfter(15, undefined, supabase.from("corrected_prices").select("ware, kronor").is("chain", null).abortSignal(limit).overrideTypes<{ ware: string; kronor: number }[], { merge: false }>()),
  ]);
  // Without an answer the status is 0.
  if (!inStores?.status || !paid?.data) return "unreachable";
  const householdPrices = Object.fromEntries(paid.data.map(({ ware, kronor }) => [ware, kronor]));
  const stores: readonly ListStore[] = inStores.data ?? [];
  return { stores: stores.map((store) => ({ ...store, householdPrices })), withoutStore: { hasCard: false, prices: [], householdPrices } };
}
