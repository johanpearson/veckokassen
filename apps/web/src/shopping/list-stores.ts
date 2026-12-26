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

interface Asked {
  /** Also the prices of everything else that the household has searched, for when the recipes are not known yet. */
  readonly withSearched?: boolean;
}

/** None when the database refused. Then nobody knows which prices still hold, so there are only our own estimates. */
export async function loadListStores(week: string, wares: readonly string[], { withSearched = false }: Asked = {}): Promise<readonly ListStore[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = supabase.rpc("prices_for_list", { week, wares, with_searched: withSearched }).abortSignal(timeLimit());
  const result = await orAfter(15, undefined, asked);
  // Without an answer the status is 0.
  return result?.status ? (result.data ?? []) : "unreachable";
}
