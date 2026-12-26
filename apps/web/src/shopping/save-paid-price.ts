import type { StoreKey } from "@veckokassen/price-sources";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

export interface PaidPrice {
  readonly ware: string;
  readonly store: StoreKey;
  /** For one package. undefined takes the price away. */
  readonly kronor: number | undefined;
}

/** For the whole household. false when it was not saved. */
export async function savePaidPrice({ ware, store: { chain, storeId }, kronor }: PaidPrice): Promise<boolean> {
  const row = { ware, chain, store_id: storeId };
  const prices = supabase.from("corrected_prices");
  const change = kronor === undefined ? prices.delete().match(row) : prices.upsert({ ...row, kronor }, { onConflict: "household_id,ware,chain,store_id" });
  return (await orAfter(15, undefined, change.abortSignal(timeLimit())))?.error === null;
}
