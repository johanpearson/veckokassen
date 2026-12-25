import { orAfter, supabase } from "../account/supabase";
import type { WareLinks } from "./ware-links";

/** Links that nobody has decided about are left as they are. false when something was not saved. */
export async function saveLinks({ ware, links }: WareLinks): Promise<boolean> {
  const saves = links.map(({ store, product }) =>
    supabase
      .from("store_wares")
      .update({ is_reviewed: product !== undefined, product: product ?? null })
      .match({ ware, chain: store.chain, store_id: store.storeId }),
  );
  const answers = await orAfter(15, undefined, Promise.all(saves));
  return answers?.every(({ error }) => error === null) ?? false;
}
