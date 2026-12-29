import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { cheapest, type Paid, paying, type ProductPrice, type Terms } from "./deals.ts";
import { type Unit, unitFor } from "./ingredient-words.ts";
import { estimatedPrices } from "./prices.ts";
import { type Cost, packsNeeded, type Purchase, purchaseOf, sumOf, itemsWithAmount } from "./purchase.ts";
import type { Price } from "./read-prices.ts";
import { roughPurchaseOf } from "./rough-purchase.ts";
import type { ShoppingItem } from "./shopping-list.ts";
import type { StoreProduct } from "./suggested-product.ts";

/** What the store calls a product. */
export type NamedProduct = Pick<StoreProduct, "name" | "brand">;

/** Phones can have lists from before the name and the brand were there. */
export interface WarePrice extends ProductPrice, Partial<NamedProduct> {
  /** The name on the list. It does not have to be in prices.ts. A ware can have several products. */
  readonly ware: string;
}

export interface StoreWithPrices {
  readonly hasCard: boolean;
  /** Only what holds today. */
  readonly prices: readonly WarePrice[];
  /** What the household has paid there, in kronor for one of our own packages, by the name of the ware. Phones can have lists from before it existed. */
  readonly correctedPrices?: Readonly<Record<string, number>>;
  /** The same, but for a price that was corrected without a store. It holds in all of them, instead of our own estimate. */
  readonly householdPrices?: Readonly<Record<string, number>>;
}

/** In a campaign, which can be for another brand than the one that is linked. */
export interface OfferPurchase extends Purchase {
  readonly kind: "offer";
  /** undefined on a phone with an old list. */
  readonly product: NamedProduct | undefined;
  readonly terms: Terms;
}

interface OrdinaryPurchase extends Purchase {
  /** Our own estimate, what the household has paid, or the store's price. */
  readonly kind: "estimated" | "corrected" | "fetched";
}

export type StorePurchase = OrdinaryPurchase | OfferPurchase;

export interface StoreCost extends Cost {
  /** How many of the prices that are our own estimates. */
  readonly estimated: number;
  /** How many that are what the household has paid. */
  readonly corrected: number;
  /** How many that are the store's, with or without a campaign. */
  readonly fetched: number;
}

/** What to buy to have enough, at the store's prices when they are known. Without a store it is our own estimate. undefined when neither can be compared with what the recipes need. */
export function purchaseIn(item: ShoppingItem, store?: StoreWithPrices): StorePurchase | undefined {
  const known = productsFor(item, store).flatMap(({ pack, packsPer, paidFor, product }) => {
    const { packs, needed } = packsNeeded(item, { packsPer });
    const paid = packs > 0 ? paidFor(packs) : undefined;
    return paid ? [{ packs, pack, kronor: paid.kronor, used: (paid.kronor * needed) / packs, ...kindOf(paid, product) }] : [];
  });
  return cheapest(known) ?? ownPurchaseIn(item, store);
}

function kindOf({ offers }: Paid, product: NamedProduct | undefined): Pick<OrdinaryPurchase, "kind"> | Omit<OfferPurchase, keyof Purchase> {
  if (offers.length === 0) return { kind: "fetched" };
  return { kind: "offer", product, terms: { count: Math.max(...offers.map(({ count }) => count)), needsCard: offers.some(({ needsCard }) => needsCard) } };
}

/** At what the household has paid in the store or without one, or else at our own estimate, which is rough for a ware that is not in prices.ts. For when the store's price is not known. */
export function ownPurchaseIn(item: ShoppingItem, store?: StoreWithPrices): StorePurchase | undefined {
  const estimate = purchaseOf(item);
  if (!estimate) return roughPurchaseOf(item);
  const paid = store?.correctedPrices?.[item.name] ?? store?.householdPrices?.[item.name];
  if (paid === undefined) return { ...estimate, kind: "estimated" };
  const kronor = estimate.packs * paid;
  return { ...estimate, kronor, used: (estimate.used * kronor) / estimate.kronor, kind: "corrected" };
}

/** A product in the store that can be compared with our own package, or with what the recipes need when we have none. */
export interface ComparedProduct extends Pick<Price, "pack" | "packsPer"> {
  /** undefined when the household cannot get any of the prices. */
  readonly paidFor: ReturnType<typeof paying>;
  readonly product: NamedProduct | undefined;
}

function compared(product: WarePrice, hasCard: boolean): ComparedProduct | undefined {
  const { name, brand = null } = product;
  const pack = packOf(product);
  if (!pack) return undefined;
  const paidFor = paying(product, { hasCard });
  const named = { pack, product: name === undefined ? undefined : { name, brand } };
  const price = estimatedPrices.get(product.ware);
  if (!price) return { ...named, ...withoutOurs(inBaseUnit(pack), paidFor) };
  const size = sizeOf(inBaseUnit(pack), price);
  return size && { ...named, packsPer: packsPerIn(size, price), paidFor };
}

/** For a ware that is not in prices.ts. Without our conversions, only the same measure can be compared. */
function withoutOurs({ amount, unit }: Quantity, paidFor: ComparedProduct["paidFor"]): Pick<ComparedProduct, "packsPer" | "paidFor"> {
  // Stores call a whole bag one piece too. One is enough either way, but nobody knows how many bags four pieces are.
  const isAnySize = amount === 1 && unit === "st";
  return { packsPer: new Map([[unit, 1 / amount]]), paidFor: isAnySize ? (packs) => (packs === 1 ? paidFor(packs) : undefined) : paidFor };
}

/** Reads each store only once, since the planner prices every recipe. */
const known = new WeakMap<StoreWithPrices, ReadonlyMap<string, readonly ComparedProduct[]>>();
function productsIn(store: StoreWithPrices) {
  const before = known.get(store);
  if (before) return before;
  const products = new Map<string, ComparedProduct[]>();
  for (const price of store.prices) {
    const product = compared(price, store.hasCard);
    if (product) products.set(price.ware, [...(products.get(price.ware) ?? []), product]);
  }
  known.set(store, products);
  return products;
}

/** What the ware can be bought as in the store. */
export const productsFor = ({ name }: Pick<ShoppingItem, "name">, store?: StoreWithPrices): readonly ComparedProduct[] => (store && productsIn(store).get(name)) ?? [];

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
  const purchases = itemsWithAmount(items).map((item) => purchaseIn(item, store));
  const sum = sumOf(purchases);
  const countOf = (kind: StorePurchase["kind"]) => purchases.filter((purchase) => purchase?.kind === kind).length;
  return { ...sum, estimated: countOf("estimated"), corrected: countOf("corrected"), fetched: countOf("fetched") + countOf("offer") };
}

export interface StoreSum<S> {
  readonly store: S;
  /** For the whole list in this store alone. */
  readonly cost: StoreCost;
  /** Most of the prices are our own estimates, so the difference to another store says little. */
  readonly isUncertain: boolean;
}

/** The whole list in each store. The first one is the store to suggest. Compares only what has a price in all of them, or a store would look cheaper because it lacks one. */
export function cheapestFirst<S extends StoreWithPrices>(items: readonly ShoppingItem[], stores: readonly S[]): readonly StoreSum<S>[] {
  const inAll = items.filter((item) => stores.every((store) => purchaseIn(item, store)));
  return stores
    .map((store) => {
      const cost = costIn(items, store);
      return { comparableKronor: costIn(inAll, store).toBuy, sum: { store, cost, isUncertain: cost.estimated > cost.fetched + cost.corrected } };
    })
    .sort((a, b) => a.comparableKronor - b.comparableKronor || a.sum.cost.withoutPrice - b.sum.cost.withoutPrice || a.sum.cost.estimated - b.sum.cost.estimated)
    .map(({ sum }) => sum);
}
