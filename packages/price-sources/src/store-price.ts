import type { ProductPrice, StoreProduct } from "@veckokassen/domain";

/** What Primat says that one product costs in one store. */
export interface StorePrice extends Required<Omit<StoreProduct, "isForSale">>, ProductPrice {
  /** The last day, such as "2026-12-27". */
  readonly offerEndsOn: string | null;
}

export interface Prices {
  /** What Primat counts, so also products that we can't read. */
  readonly rows: number;
  readonly prices: readonly StorePrice[];
}
