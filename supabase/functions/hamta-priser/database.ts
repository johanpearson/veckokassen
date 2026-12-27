import type { StoreProduct } from "@veckokassen/domain";
import type { Chain, StorePrice } from "@veckokassen/price-sources";
import { callDatabase } from "../_shared/call-database.ts";

export interface Link {
  readonly ware: string;
  readonly product: StoreProduct;
  /** A household has approved it. Otherwise the app has linked it by itself. */
  readonly isReviewed: boolean;
  /** The household wants to know about campaigns on it. */
  readonly isWatched: boolean;
}

export interface StoreToPrice {
  readonly chain: Chain;
  readonly store_id: string;
  /** false when Primat has little more than the store's offers. */
  readonly is_whole: boolean;
  readonly links: readonly Link[];
  /** Does not have all its campaigns since the last Monday or Thursday. */
  readonly is_waiting: boolean;
}

export interface PriceToSave extends StorePrice {
  /** Those that a campaign is certain for although nobody has linked it. */
  readonly wares: readonly string[];
  /** Those that somebody watches and that a campaign is on the shelf of. They give no price on the list, since the name can be of something else. */
  readonly shelfWares: readonly string[];
}

export interface Fetch {
  readonly prices: readonly PriceToSave[];
  /** false when the campaigns could not be fetched. Then the last ones stay, and the store goes first the next time. */
  readonly isComplete: boolean;
}

interface End {
  readonly rowsLeft: number;
  /** After this nobody can start another visit. */
  readonly refusedStatus: number | undefined;
}

export interface Database {
  /** Only "free" allows a visit to Primat, and at most that many rows. */
  claim(): Promise<{ readonly status: "free"; readonly rows: number } | { readonly status: "refused" | "busy" | "usedUp" }>;
  /** Ends the visit. */
  release(end: End): Promise<unknown>;
  /** The one that has waited longest first. */
  storesToPrice(): Promise<readonly StoreToPrice[]>;
  /** Replaces what the store had. */
  save(store: StoreToPrice, fetched: Fetch): Promise<unknown>;
}

/** The database refuses everyone but the job, which sends the key with full access. */
export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const call = (name: string, body: object) => callDatabase({ request, supabaseUrl }, `rpc/${name}`, body);
  return {
    claim: () => call("claim_primat_prices", {}),
    release: ({ rowsLeft, refusedStatus }) => call("release_primat_prices", { rows_left: rowsLeft, refused_status: refusedStatus ?? null }),
    storesToPrice: () => call("stores_to_price", {}),
    save: ({ chain, store_id }, { prices, isComplete }) => call("save_store_prices", { chain, store_id, prices, is_complete: isComplete }),
  };
}
