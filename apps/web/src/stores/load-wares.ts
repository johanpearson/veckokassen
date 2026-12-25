import { answerOf, supabase } from "../account/supabase";
import type { StoreWithWares } from "./ware-links";

/** One list for each store, since the database gives at most 1 000 rows in a list. undefined when we can't reach them. */
export function loadWares(): Promise<StoreWithWares[] | null | undefined> {
  const asked = supabase.from("stores").select("chain, storeId:store_id, name, wares:store_wares(ware, hits, isReviewed:is_reviewed, product)").eq("is_chosen", true).order("name").order("store_id");
  return answerOf(asked.overrideTypes<StoreWithWares[], { merge: false }>());
}
