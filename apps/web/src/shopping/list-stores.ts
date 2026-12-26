import type { ShoppingItem, StoreWithPrices } from "@veckokassen/domain";
import type { StoreKey } from "@veckokassen/price-sources";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

/** A store that the household compares, with its prices for the list. */
export interface ListStore extends StoreKey, StoreWithPrices {
  readonly name: string;
  /** The household has chosen it for the week. */
  readonly isForWeek: boolean;
}

/** undefined when we can't reach them. */
export function loadListStores(week: string, items: readonly ShoppingItem[]): Promise<readonly ListStore[] | null | undefined> {
  return answerOf(supabase.rpc("prices_for_list", { week, wares: items.map(({ name }) => name) }).abortSignal(timeLimit()));
}
