import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { cheapest, paidFor, type ProductPrice } from "./deals.ts";
import { type Unit, unitFor } from "./ingredient-words.ts";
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

/** undefined when the package cannot be compared with ours, or when the household cannot get any of the prices. */
function purchaseOfProduct({ item, price, product, hasCard }: Wanted): StorePurchase | undefined {
  const pack = packOf(product);
  const size = pack && sizeOf(inBaseUnit(pack), price);
  if (!pack || !size) return undefined;
  const { packs, needed } = packsNeeded(item, { packsPer: packsPerIn(size, price) });
  const paid = paidFor(packs, product, { hasCard });
  return paid && { packs, pack, kronor: paid.kronor, used: (paid.kronor * needed) / packs, kind: paid.isOffer ? "offer" : "fetched" };
}

/** A weight or a volume, after inBaseUnit. */
const isMeasured = (unit: Unit) => unit === "g" || unit === "ml";
const isCounted = ({ pack }: Price) => !isMeasured(inBaseUnit(pack).unit);

/** How many of our packages one of the store's is. */
interface Size {
  /** For a recipe that gives a weight or a volume. */
  readonly exact: number;
  /** For a recipe that counts pieces. */
  readonly inPieces: number;
}

/** undefined when they cannot be compared. */
function sizeOf({ amount, unit }: Quantity, price: Price): Size | undefined {
  // Stores call a whole can, pot or bunch one piece.
  const isOnePiece = amount === 1 && unit === "st";
  const isOneOfOurs = price.pack.amount === 1 && isCounted(price);
  if (isOnePiece && isOneOfOurs) return { exact: 1, inPieces: 1 };
  const exact = amount * (price.packsPer.get(unit) ?? 0);
  if (exact === 0) return undefined;
  return { exact, inPieces: isMeasured(unit) && isCounted(price) ? wholePieces(exact * price.pack.amount) / price.pack.amount : exact };
}

/**
 * A can of 390 g is one can, although ours has 400 g, and a big one is still one. Rounds down, so that the list never gets too little.
 * shortcut: a multipack of small pieces can count as fewer big ones, until the store's own number of pieces is known.
 */
const wholePieces = (pieces: number) => Math.floor(pieces + 0.15) || pieces;

/** Of the store's packages. */
const packsPerIn = ({ exact, inPieces }: Size, { packsPer }: Price) => new Map([...packsPer].map(([unit, ours]) => [unit, ours / (isMeasured(unit) ? exact : inPieces)]));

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
