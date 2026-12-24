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
}

/** What to buy to have enough. undefined when the price is not known, or when an amount cannot be converted for certain. */
export function purchaseOf({ name, quantities }: ShoppingItem, prices = estimatedPrices): Purchase | undefined {
  const price = prices.get(name);
  if (!price || quantities.length === 0) return undefined;
  const needed = quantities.map((quantity) => packsFor(quantity, price)).reduce((sum, packs) => sum + packs, 0);
  // Not a number when a conversion is missing. Rounded first, or 0.1 + 0.2 would be more than 0.3.
  const packs = Math.ceil(Number(needed.toFixed(6)));
  return packs > 0 ? { packs, pack: price.pack, kronor: packs * price.kronor, used: needed * price.kronor } : undefined;
}

function packsFor(quantity: Quantity, { packsPer }: Price): number {
  const { amount, unit } = inBaseUnit(quantity);
  return amount * (packsPer.get(unit) ?? Number.NaN);
}

export interface Cost {
  /** For whole packages. */
  readonly toBuy: number;
  /** For what the recipes use. */
  readonly used: number;
  /** How many items that are in neither sum. */
  readonly withoutPrice: number;
}

export function costOf(items: readonly ShoppingItem[], prices = estimatedPrices): Cost {
  const purchases = items.map((item) => purchaseOf(item, prices)).filter((purchase) => purchase !== undefined);
  return {
    toBuy: purchases.reduce((sum, { kronor }) => sum + kronor, 0),
    used: purchases.reduce((sum, { used }) => sum + used, 0),
    withoutPrice: items.length - purchases.length,
  };
}
