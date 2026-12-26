import type { StoreProduct } from "@veckokassen/domain";
import type { Chain } from "@veckokassen/price-sources";
import { callDatabase } from "./call-database.ts";

export interface WareToSearch {
  readonly household_id: string;
  readonly ware: string;
  readonly chain: Chain;
  readonly store_id: string;
  /** Of all, also those that are not in this answer. */
  readonly left_to_search: number;
}

export interface Database {
  /** Only "free" allows a visit to Primat. */
  claim(rows: number): Promise<"free" | "refused" | "busy" | "usedUp">;
  /** Ends the visit. With a status, nobody can start another. */
  release(refusedStatus: number | undefined): Promise<unknown>;
  waresToSearch(wares: readonly string[]): Promise<readonly WareToSearch[]>;
  /** Links the certain hit if the store has everything and the household has not approved another. */
  saveSearch(search: WareToSearch, hits: readonly StoreProduct[], certain: StoreProduct | undefined): Promise<unknown>;
}

// About 20 seconds, so that the app can show how far it has come. See maxSeconds in fraga-primat.
const searchesAtATime = 10;

export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const call = (name: string, body: object) => callDatabase({ request, supabaseUrl }, `rpc/${name}`, body);
  return {
    claim: (rows) => call("claim_primat", { rows }),
    release: (refusedStatus) => call("release_primat", { refused_status: refusedStatus ?? null }),
    waresToSearch: (wares) => call(`wares_to_search?limit=${searchesAtATime}`, { wares }),
    saveSearch: ({ household_id, ware, chain, store_id }, hits, certain) => call("save_ware_search", { household_id, ware, chain, store_id, hits, certain }),
  };
}
