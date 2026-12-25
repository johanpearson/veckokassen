import type { WareOnShelf } from "@veckokassen/domain";
import type { Chain, StorePrice } from "@veckokassen/price-sources";
import type { Link, StoreToPrice } from "./database.ts";

export interface Fetched {
  readonly store: StoreToPrice;
  /** Those of the linked products that the store has. */
  readonly linked: readonly StorePrice[];
}

export interface StorePrices extends Fetched {
  /** Where the chain has what is approved for each ware. */
  readonly shelves: readonly WareOnShelf[];
}

/** The barcode is the same in every store, whatever they call the product. */
const barcodeOrId = ({ gtin, id }: Pick<StorePrice, "gtin" | "id">) => gtin ?? `id ${id}`;

/** Each product once, also when it is linked to several wares. */
export const productsIn = ({ links }: StoreToPrice) => [...new Map(links.map(({ product }) => [barcodeOrId(product), product])).values()];

/** Leaves out a store where nothing is linked, not even in the chain, since we know nothing to save there. */
export const withShelves = (fetched: readonly Fetched[]): StorePrices[] =>
  fetched.map((prices) => ({ ...prices, shelves: shelvesIn(prices.store.chain, fetched) })).filter(({ store, shelves }) => store.links.length > 0 || shelves.length > 0);

/** The shelf is the same in all the stores of the chain. */
function shelvesIn(chain: Chain, fetched: readonly Fetched[]): WareOnShelf[] {
  const inChain = fetched.filter(({ store }) => store.chain === chain);
  const categories = new Map(inChain.flatMap(({ linked }) => linked).map((price) => [barcodeOrId(price), price.category]));
  const shelfOf = ({ ware, product }: Link) => {
    const category = categories.get(barcodeOrId(product)) ?? product.category;
    return category ? [{ ware, category }] : [];
  };
  return inChain.flatMap(({ store }) => store.links.flatMap(shelfOf));
}
