import { campaignPrice, cheapest, type ProductPrice, type Terms } from "./deals.ts";
import type { StoreProduct } from "./suggested-product.ts";

/** A campaign on something that the household watches. */
export interface WatchedPrice extends ProductPrice, Pick<StoreProduct, "name" | "brand"> {
  /** The name that the household watches. */
  readonly ware: string;
}

export interface WatchedOffer {
  readonly ware: string;
  readonly product: WatchedPrice;
  /** For as many as terms asks for. */
  readonly kronor: number;
  readonly terms: Terms;
}

/**
 * One for each ware that has a campaign in the store that the household can get.
 * shortcut: the lowest price for one package, so a small one can hide a better price on a big one. Compare the price per kilo if that is ever a problem.
 */
export function watchedOffers(prices: readonly WatchedPrice[], store: { readonly hasCard: boolean }): WatchedOffer[] {
  const offers = prices.flatMap((product) => {
    const price = campaignPrice(product, store);
    return price ? [{ ...price, product }] : [];
  });
  return [...new Set(prices.map(({ ware }) => ware))].flatMap((ware) => {
    const best = cheapest(offers.filter(({ product }) => product.ware === ware));
    return best ? [{ ware, product: best.product, kronor: best.kronor * best.count, terms: { count: best.count, needsCard: best.needsCard } }] : [];
  });
}
