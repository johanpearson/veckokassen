// The database has the same chains, see supabase/migrations/20261225080000_stores.sql.
export const chains = ["ica", "citygross", "lidl", "coop"] as const;
export type Chain = (typeof chains)[number];

/** What Primat calls a store. */
export interface StoreKey {
  readonly chain: Chain;
  /** Only unique in the chain. */
  readonly storeId: string;
}

export interface NearbyStore extends StoreKey {
  readonly name: string;
  /** false when Primat has little more than the store's offers. */
  readonly isWhole: boolean;
  readonly km: number;
}
