import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { estimatedPrices } from "./prices.ts";
import type { Price } from "./read-prices.ts";
import type { ShoppingItem } from "./shopping-list.ts";

export interface Purchase {
  /** Whole packages. */
  readonly packs: number;
  readonly pack: Quantity;
  /** For all the packages. */
  readonly kronor: number;
  /** The part of kronor that the recipes use. */
  readonly used: number;
  /** The package is one of a similar ware, so it says nothing about how much to buy of this one. */
  readonly isRough?: true;
}

/** What to buy to have enough. undefined when the price is not known, or when an amount cannot be converted for certain. */
export function purchaseOf(item: ShoppingItem, prices = estimatedPrices): Purchase | undefined {
  const price = prices.get(item.name);
  if (!price) return undefined;
  const { packs, needed } = packsNeeded(item, price);
  return packs > 0 ? { packs, pack: price.pack, kronor: packs * price.kronor, used: needed * price.kronor } : undefined;
}

/** Whole packages, and how much of them that the recipes use. Not a number when a conversion is missing. */
export function packsNeeded({ quantities, isAnyPack }: ShoppingItem, price: Pick<Price, "packsPer">): { readonly packs: number; readonly needed: number } {
  if (isAnyPack) return { packs: 1, needed: 1 };
  const needed = quantities.map((quantity) => packsFor(quantity, price)).reduce((sum, packs) => sum + packs, 0);
  // Rounded first, or 0.1 + 0.2 would be more than 0.3.
  return { packs: Math.ceil(Number(needed.toFixed(6))), needed };
}

function packsFor(quantity: Quantity, { packsPer }: Pick<Price, "packsPer">): number {
  const { amount, unit } = inBaseUnit(quantity);
  return amount * (packsPer.get(unit) ?? Number.NaN);
}

/** What the planner counts for a ware without a price: more than most wares cost, so that the recipe never looks cheap because of it, but still comes before one that is dear for certain. */
export const kronorWithoutPrice = 50;

export interface Cost {
  /** For whole packages. */
  readonly toBuy: number;
  /** For what the recipes use. */
  readonly used: number;
  /** How many items that are in neither sum. */
  readonly withoutPrice: number;
}

export const costOf = (items: readonly ShoppingItem[], prices = estimatedPrices): Cost => sumOf(itemsWithAmount(items).map((item) => purchaseOf(item, prices)));

/** The others are a pinch of salt or the like, which costs next to nothing, so their price is not missed. */
export const itemsWithAmount = (items: readonly ShoppingItem[]) => items.filter(({ quantities }) => quantities.length > 0);

/** One for each item with an amount, undefined for those without a price. */
export function sumOf(purchases: readonly (Purchase | undefined)[]): Cost {
  const priced = purchases.filter((purchase) => purchase !== undefined);
  return {
    toBuy: priced.reduce((sum, { kronor }) => sum + kronor, 0),
    used: priced.reduce((sum, { used }) => sum + used, 0),
    withoutPrice: purchases.length - priced.length,
  };
}
