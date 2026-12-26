import type { StoreKey } from "@veckokassen/price-sources";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

/** For the whole household. false when it was not saved. */
export async function saveWeekStore(week: string, { chain, storeId }: StoreKey): Promise<boolean> {
  if (!navigator.onLine) return false;
  const change = supabase.from("week_stores").upsert({ week, chain, store_id: storeId }, { onConflict: "household_id,week" }).abortSignal(timeLimit());
  return (await orAfter(15, undefined, change))?.error === null;
}
