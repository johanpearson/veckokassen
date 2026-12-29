import { addedQuantities, type Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import type { OwnWare } from "./own-ware.ts";
import { estimatedPrices } from "./prices.ts";
import type { Product } from "./products.ts";
import type { ShoppingItem } from "./shopping-list.ts";

const measuredIn = (wares: readonly OwnWare[]) => wares.flatMap(({ quantity }) => quantity ?? []);

/** A ware that no recipe needs. Without an amount it is one package. */
export function ownItem(product: Product, wares: readonly OwnWare[]): ShoppingItem {
  const measured = measuredIn(wares);
  const inPacks = measured.length > 0 ? measured.map((quantity) => packsOf(product, quantity)) : [packsOf(product, { amount: 1, unit: "förpackning" })];
  return { ...product, quantities: addedQuantities(inPacks), hasUnmeasured: false, isAnyPack: measured.length === 0 && !estimatedPrices.has(product.name), isOwn: true };
}

const packs = new Set<Unit>(["st", "förpackning"]);
/** "2 mjölk" is two packages. */
function packsOf({ name }: Product, quantity: Quantity): Quantity {
  const price = estimatedPrices.get(name);
  if (!price) return quantity.unit === "förpackning" ? { ...quantity, unit: "st" } : quantity;
  return packs.has(quantity.unit) && !price.packsPer.has(quantity.unit) ? { amount: quantity.amount * price.pack.amount, unit: price.pack.unit } : quantity;
}

/** What a recipe needs, and the own wares that can be added to it. */
export const withOwn = (item: ShoppingItem, wares: readonly OwnWare[]): ShoppingItem => ({ ...item, quantities: addedQuantities([...item.quantities, ...measuredIn(wares)]) });
