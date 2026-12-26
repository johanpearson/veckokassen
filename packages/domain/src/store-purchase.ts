import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { cheapest, paidFor, type ProductPrice } from "./deals.ts";
import { unitFor } from "./ingredient-words.ts";
import { estimatedPrices } from "./prices.ts";
import { type Cost, packsNeeded, type Purchase, purchaseOf, sumOf } from "./purchase.ts";
import type { Price } from "./read-prices.ts";
import type { ShoppingItem } from "./shopping-list.ts";

export interface WarePrice extends ProductPrice {
  /** The name in prices.ts. A ware can have several products. */
  readonly ware: string;
}

export interface StoreWithPrices {
  readonly hasCard: boolean;
  /** Only what holds today. */
  readonly prices: readonly WarePrice[];
}

export interface StorePurchase extends Purchase {
  /** Our own estimate, the store's price, or the store's price in a campaign. */
  readonly kind: "estimated" | "fetched" | "offer";
}

export interface StoreCost extends Cost {
  /** How many of the prices that are our own estimates. */
  readonly estimated: number;
  /** How many that are the store's, with or without a campaign. */
  readonly fetched: number;
}

/** What to buy to have enough, at the store's prices when they are known. Without a store it is our own estimate. */
export function purchaseIn(item: ShoppingItem, store?: StoreWithPrices): StorePurchase | undefined {
  const price = estimatedPrices.get(item.name);
  const estimate = purchaseOf(item);
  if (!price || !estimate) return undefined;
  const products = store?.prices.filter(({ ware }) => ware === item.name) ?? [];
  const known = products.flatMap((product) => purchaseOfProduct({ item, price, product, hasCard: store?.hasCard ?? false }) ?? []);
  return cheapest(known) ?? { ...estimate, kind: "estimated" };
}

interface Wanted {
  readonly item: ShoppingItem;
  readonly price: Price;
  readonly product: ProductPrice;
  readonly hasCard: boolean;
}

/** undefined when the package cannot be compared with ours for certain, or when the household cannot get any of the prices. */
function purchaseOfProduct({ item, price, product, hasCard }: Wanted): StorePurchase | undefined {
  const pack = packOf(product);
  if (!pack) return undefined;
  const { amount, unit } = inBaseUnit(pack);
  // How many of our packages one of the store's is.
  const size = amount * (price.packsPer.get(unit) ?? 0);
  if (size === 0) return undefined;
  const { packs, needed } = packsNeeded(item, { packsPer: new Map([...price.packsPer].map(([each, packsPer]) => [each, packsPer / size])) });
  const paid = paidFor(packs, product, { hasCard });
  return paid && { packs, pack, kronor: paid.kronor, used: (paid.kronor * needed) / packs, kind: paid.isOffer ? "offer" : "fetched" };
}

function packOf({ amount, unit: word }: ProductPrice): Quantity | undefined {
  const unit = unitFor(word?.toLowerCase());
  return amount && unit ? { amount, unit } : undefined;
}

export function costIn(items: readonly ShoppingItem[], store?: StoreWithPrices): StoreCost {
  const purchases = items.map((item) => purchaseIn(item, store));
  const sum = sumOf(purchases);
  const estimated = purchases.filter((purchase) => purchase?.kind === "estimated").length;
  return { ...sum, estimated, fetched: items.length - sum.withoutPrice - estimated };
}

export interface StoreSum<S> {
  readonly store: S;
  /** For the whole list in this store alone. */
  readonly cost: StoreCost;
  /** Most of the prices are our own estimates, so the difference to another store says little. */
  readonly isUncertain: boolean;
}

/** The whole list in each store. The first one is the store to suggest. */
export const cheapestFirst = <S extends StoreWithPrices>(items: readonly ShoppingItem[], stores: readonly S[]): readonly StoreSum<S>[] =>
  stores
    .map((store) => {
      const cost = costIn(items, store);
      return { store, cost, isUncertain: cost.estimated > cost.fetched };
    })
    .sort((a, b) => a.cost.toBuy - b.cost.toBuy || a.cost.estimated - b.cost.estimated);
