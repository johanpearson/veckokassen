import type { WareOnShelf } from "@veckokassen/domain";
import type { StorePrice } from "@veckokassen/price-sources";
import type { Link, StoreToPrice } from "./database.ts";

export interface Fetched {
  readonly store: StoreToPrice;
  /** Those of the linked products that the store has. */
  readonly linked: readonly StorePrice[];
}

export interface StorePrices extends Fetched {
  /** Where the chain has what is linked to each ware. */
  readonly shelves: readonly WareOnShelf[];
  /** Those of the wares that somebody watches. */
  readonly watchedShelves: readonly WareOnShelf[];
}

/** The barcode is the same in every store, whatever they call the product. */
const barcodeOrId = ({ gtin, id }: Pick<StorePrice, "gtin" | "id">) => gtin ?? `id ${id}`;

/** Each product once, also when it is linked to several wares. */
export const productsIn = ({ links }: StoreToPrice) => [...new Map(links.map(({ product }) => [barcodeOrId(product), product])).values()];

/** The links are those of all stores, since the shelf is the same in all the stores of the chain. */
export function withShelves(fetched: readonly Fetched[], stores: readonly StoreToPrice[]): StorePrices[] {
  const watched = new Set(stores.flatMap(({ links }) => links.filter(({ isWatched }) => isWatched).map(({ ware }) => ware)));
  return fetched.map((prices) => {
    const shelves = shelvesFor(prices.store, fetched, stores);
    return { ...prices, shelves, watchedShelves: shelves.filter(({ ware }) => watched.has(ware)) };
  });
}

function shelvesFor({ chain, is_whole: isWhole }: StoreToPrice, fetched: readonly Fetched[], stores: readonly StoreToPrice[]): WareOnShelf[] {
  const linked = fetched.filter(({ store }) => store.chain === chain).flatMap((prices) => prices.linked);
  const categories = new Map(linked.map((price) => [barcodeOrId(price), price.category]));
  const shelfOf = ({ ware, product }: Link) => {
    const category = categories.get(barcodeOrId(product)) ?? product.category;
    return category ? [{ ware, category }] : [];
  };
  const links = stores.filter((store) => store.chain === chain).flatMap((store) => store.links);
  return trusted(links, isWhole).flatMap(shelfOf);
}

/** What the app has linked can be wrong, and the shelf is for the whole chain. So it only counts where nobody has approved anything for the ware, and never in a store with mostly offers. */
function trusted(links: readonly Link[], isWhole: boolean): readonly Link[] {
  const reviewed = links.filter(({ isReviewed }) => isReviewed);
  const wares = new Set(reviewed.map(({ ware }) => ware));
  return isWhole ? [...reviewed, ...links.filter(({ ware, isReviewed }) => !isReviewed && !wares.has(ware))] : reviewed;
}
