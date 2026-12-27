import { addedQuantities, inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import type { OwnWare } from "./own-ware.ts";
import { estimatedPrices } from "./prices.ts";
import type { Product } from "./products.ts";
import type { ShoppingItem } from "./shopping-list.ts";

const measuredIn = (wares: readonly OwnWare[]) => wares.map(({ quantity }) => quantity).filter((quantity) => quantity !== undefined);

/** A ware that no recipe needs. Without an amount it is one package. */
export function ownItem(product: Product, wares: readonly OwnWare[]): ShoppingItem {
  const measured = measuredIn(wares);
  const inPacks = measured.length > 0 ? measured.map((quantity) => packsOf(product, quantity)) : [packsOf(product, { amount: 1, unit: "förpackning" })];
  return { ...product, quantities: addedQuantities(inPacks), hasUnmeasured: false, isAnyPack: measured.length === 0 && !estimatedPrices.has(product.name) };
}

const packs = new Set<Unit>(["st", "förpackning"]);
/** "2 mjölk" is two packages. */
function packsOf({ name }: Product, quantity: Quantity): Quantity {
  const price = estimatedPrices.get(name);
  if (!price) return quantity.unit === "förpackning" ? { ...quantity, unit: "st" } : quantity;
  return packs.has(quantity.unit) && !price.packsPer.has(quantity.unit) ? { amount: quantity.amount * price.pack.amount, unit: price.pack.unit } : quantity;
}

/** A ware that a recipe needs too. apart is what cannot be added for certain, or the whole ware would lose its price. */
export function withOwn(item: ShoppingItem, wares: readonly OwnWare[]): { readonly item: ShoppingItem; readonly apart: readonly Quantity[] } {
  const units = new Set(item.quantities.map((quantity) => inBaseUnit(quantity).unit));
  const canAdd = (quantity: Quantity) => {
    const { unit } = inBaseUnit(quantity);
    return units.size === 0 || units.has(unit) || estimatedPrices.get(item.name)?.packsPer.has(unit) === true;
  };
  const measured = measuredIn(wares);
  return { item: { ...item, quantities: addedQuantities([...item.quantities, ...measured.filter(canAdd)]) }, apart: addedQuantities(measured.filter((quantity) => !canAdd(quantity))) };
}
