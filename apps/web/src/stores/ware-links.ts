import { canBePriced, estimatedWares, type StoreProduct, suggestedProduct } from "@veckokassen/domain";
import type { StoreKey } from "@veckokassen/price-sources";

/** What the search for a ware gave in one store. */
export interface StoreWare {
  readonly ware: string;
  /** The best match first. */
  readonly hits: readonly StoreProduct[];
  readonly isReviewed: boolean;
  /** Linked by the app when it is not reviewed. null also when it is reviewed and the store does not have the ware. */
  readonly product: StoreProduct | null;
}

export interface StoreWithWares extends StoreKey {
  readonly name: string;
  readonly wares: readonly StoreWare[];
}

export interface Link extends Pick<StoreWare, "hits" | "isReviewed"> {
  readonly store: StoreKey & { readonly name: string };
  /** The app has linked it by itself, and nobody has reviewed it. */
  readonly isAutomatic: boolean;
  /** Approved or linked by the app, and otherwise only suggested. null when the store does not have it, undefined when nobody knows. */
  readonly product: StoreProduct | null | undefined;
}

export interface WareLinks {
  readonly ware: string;
  /** One for each store where the ware has been searched. */
  readonly links: readonly Link[];
}

/** Those of our own price list first, in its order, and then the others from the recipes. */
const waresIn = (stores: readonly StoreWithWares[]) => new Set([...estimatedWares, ...stores.flatMap(({ wares }) => wares.map(({ ware }) => ware)).sort((a, b) => a.localeCompare(b, "sv"))]);

export const linksIn = (stores: readonly StoreWithWares[]): WareLinks[] =>
  [...waresIn(stores)].map((ware) => ({ ware, links: linksFor(ware, stores) })).filter(({ links }) => links.length > 0);

function linksFor(ware: string, stores: readonly StoreWithWares[]): Link[] {
  const found = stores.flatMap(({ wares, ...store }) => wares.filter((other) => other.ware === ware).map(({ hits, isReviewed, product }) => ({ store, hits, isReviewed, isAutomatic: !isReviewed && product !== null, product })));
  const approved = found.flatMap(({ isReviewed, product }) => (isReviewed && product ? [product] : []));
  const certain = found.flatMap(({ hits }) => suggestedProduct(ware, hits) ?? []);
  const known = [...approved, ...certain];
  return found.map((link) => (link.isReviewed || link.isAutomatic ? link : { ...link, product: sameIn(link.hits, known) ?? suggestedProduct(ware, link.hits) }));
}

/** The barcode is the same in every store, whatever they call the product. */
const isSame = (one: StoreProduct | null | undefined, other: StoreProduct) => typeof one?.gtin === "string" && one.gtin === other.gtin;
const sameIn = (hits: readonly StoreProduct[], known: readonly StoreProduct[]) => known.flatMap((product) => hits.find((hit) => canBePriced(hit) && isSame(hit, product)) ?? [])[0];

/** Chooses in one store, and in the others that had the same product or nothing, if they have the new one too. */
export function withChoice(links: readonly Link[], index: number, product: StoreProduct | null | undefined): Link[] {
  const before = links[index]?.product;
  return links.map((link, other) => {
    if (other === index) return { ...link, product };
    const follows = link.product === undefined || (before && isSame(link.product, before));
    const same = follows && product && sameIn(link.hits, [product]);
    return same ? { ...link, product: same } : link;
  });
}
