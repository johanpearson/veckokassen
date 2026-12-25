import type { NearbyStore, StoreKey } from "@veckokassen/price-sources";

export interface Store extends Omit<NearbyStore, "km"> {
  readonly isChosen: boolean;
  readonly hasCard: boolean;
  /** When the job hamta-priser last got its prices. null: never. */
  readonly pricesFetchedAt: string | null;
  /** Only known just after a search. */
  readonly km?: number;
}

export const keyOf = ({ chain, storeId }: StoreKey) => `${chain}:${storeId}`;
