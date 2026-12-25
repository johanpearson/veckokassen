import type { StoreProduct } from "@veckokassen/domain";
import type { Chain } from "@veckokassen/price-sources";

export interface WareToSearch {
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
  saveSearch(search: WareToSearch, hits: readonly StoreProduct[]): Promise<unknown>;
}

// About 20 seconds, so that the app can show how far it has come. See maxSeconds in index.ts.
const searchesAtATime = 10;

/** Asks as the caller, so the same rules decide here as in the rest of the app. This function has no key of its own to the database. */
export function databaseFor({ headers }: Request, supabaseUrl: string | undefined): Database {
  async function call(name: string, body: object) {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { authorization: headers.get("authorization") ?? "", apikey: headers.get("apikey") ?? "", "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`the database answered ${response.status}`);
    return response.status === 204 ? undefined : response.json();
  }
  return {
    claim: (rows) => call("claim_primat", { rows }),
    release: (refusedStatus) => call("release_primat", { refused_status: refusedStatus ?? null }),
    waresToSearch: (wares) => call(`wares_to_search?limit=${searchesAtATime}`, { wares }),
    saveSearch: ({ ware, chain, store_id }, hits) => call("save_ware_search", { ware, chain, store_id, hits }),
  };
}
