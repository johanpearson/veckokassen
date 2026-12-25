import { supabase } from "../account/supabase";
import type { Store } from "./store";

/** Only the changed part, so that what someone else has changed meanwhile stays. */
export const saveStore = ({ chain, storeId, name, isWhole }: Store, { isChosen, hasCard }: Partial<Store>) =>
  supabase.from("stores").upsert(
    { chain, store_id: storeId, name, is_whole: isWhole, ...(isChosen !== undefined && { is_chosen: isChosen }), ...(hasCard !== undefined && { has_card: hasCard }) },
    { onConflict: "household_id,chain,store_id" },
  );
