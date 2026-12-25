import { answerOf, supabase } from "../account/supabase";
import type { Store } from "./store";

/** All that the household has ever chosen. undefined when we can't reach them. */
export function loadStores(): Promise<Store[] | null | undefined> {
  const asked = supabase.from("stores").select("chain, storeId:store_id, name, isWhole:is_whole, isChosen:is_chosen, hasCard:has_card, pricesFetchedAt:prices_fetched_at").order("name").order("store_id");
  return answerOf(asked.overrideTypes<Store[], { merge: false }>());
}
