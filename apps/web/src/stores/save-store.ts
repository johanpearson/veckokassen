import { supabase } from "../account/supabase";
import type { Store } from "./store";

export const saveStore = ({ chain, storeId, name, isWhole, isChosen, hasCard }: Store) =>
  supabase.from("stores").upsert({ chain, store_id: storeId, name, is_whole: isWhole, is_chosen: isChosen, has_card: hasCard }, { onConflict: "household_id,chain,store_id" });
