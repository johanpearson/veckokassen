import type { StoreKey } from "@veckokassen/price-sources";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

export interface PaidPrice {
  readonly ware: string;
  /** undefined for a price that holds in all of them. */
  readonly store: StoreKey | undefined;
  /** For one package. undefined takes the price away. */
  readonly kronor: number | undefined;
}

/** For the whole household. false when it was not saved. */
export async function savePaidPrice({ ware, store, kronor }: PaidPrice): Promise<boolean> {
  const place = { chain: store?.chain ?? null, store_id: store?.storeId ?? null };
  const prices = supabase.from("corrected_prices");
  const remove = () => (store ? prices.delete().match({ ware, ...place }) : prices.delete().eq("ware", ware).is("chain", null));
  const change = kronor === undefined ? remove() : prices.upsert({ ware, ...place, kronor }, { onConflict: "household_id,ware,chain,store_id" });
  return (await orAfter(15, undefined, change.abortSignal(timeLimit())))?.error === null;
}
