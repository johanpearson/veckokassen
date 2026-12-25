import type { StoreProduct } from "@veckokassen/domain";
import type { Chain, StorePrice } from "@veckokassen/price-sources";
import { callDatabase } from "../_shared/call-database.ts";

export interface Link {
  readonly ware: string;
  /** What a household has approved for the ware. */
  readonly product: StoreProduct;
}

export interface StoreToPrice {
  readonly chain: Chain;
  readonly store_id: string;
  readonly links: readonly Link[];
}

export interface PriceToSave extends StorePrice {
  /** Those that a campaign is certain for although nobody has linked it. */
  readonly wares: readonly string[];
}

export interface Database {
  /** Only "free" allows a visit to Primat, and at most that many rows. */
  claim(): Promise<{ readonly status: "free"; readonly rows: number } | { readonly status: "refused" | "busy" | "usedUp" }>;
  /** Ends the visit. With a status, nobody can start another. */
  release(rowsLeft: number, refusedStatus: number | undefined): Promise<unknown>;
  /** The one that has waited longest first. */
  storesToPrice(): Promise<readonly StoreToPrice[]>;
  /** Replaces what the store had. */
  save(store: StoreToPrice, prices: readonly PriceToSave[]): Promise<unknown>;
}

/** The database refuses everyone but the job, which sends the key with full access. */
export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const call = (name: string, body: object) => callDatabase({ request, supabaseUrl }, `rpc/${name}`, body);
  return {
    claim: () => call("claim_primat_prices", {}),
    release: (rowsLeft, refusedStatus) => call("release_primat_prices", { rows_left: rowsLeft, refused_status: refusedStatus ?? null }),
    storesToPrice: () => call("stores_to_price", {}),
    save: ({ chain, store_id }, prices) => call("save_store_prices", { chain, store_id, prices }),
  };
}
