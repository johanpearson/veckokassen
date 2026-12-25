import type { StoreProduct } from "@veckokassen/domain";

/** What Primat says that one product costs in one store. Kronor for one piece, also when it takes several to get the price. */
export interface StorePrice extends Required<Omit<StoreProduct, "isForSale">> {
  /** For everybody. During a campaign it can be the campaign's price. */
  readonly price: number | null;
  readonly memberPrice: number | null;
  readonly multiPrice: number | null;
  /** How many multiPrice takes. */
  readonly multiCount: number | null;
  readonly memberMultiPrice: number | null;
  readonly memberMultiCount: number | null;
  /** null when there is no campaign. Can take a card or several pieces, and in a store with mostly offers only offerLabel says so. */
  readonly offerPrice: number | null;
  /** The ordinary price during a campaign. */
  readonly normalPrice: number | null;
  /** The store's own words, such as "2 för 30". */
  readonly offerLabel: string | null;
  /** The last day, such as "2026-12-27". */
  readonly offerEndsOn: string | null;
}

export interface Prices {
  /** What Primat counts, so also products that we can't read. */
  readonly rows: number;
  readonly prices: readonly StorePrice[];
}
