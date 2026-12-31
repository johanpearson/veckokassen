import { addedQuantities, inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import { isUsedBy } from "./is-used-by.ts";
import { estimatedPrices } from "./prices.ts";
import type { ShoppingItem } from "./shopping-list.ts";
import type { WareToUseUp } from "./ware-to-use-up.ts";

/** What the household has at home already. Without an amount nobody knows if it is enough. */
export type Stock = readonly WareToUseUp[];

const inBase = ({ name, quantity }: WareToUseUp) => ({ name, quantity: quantity && inBaseUnit(quantity) });

/** Those with an amount, in the unit from inBaseUnit. */
export const measuredIn = (stock: Stock) => stock.map(inBase).flatMap(({ name, quantity }) => (quantity ? [{ name, quantity }] : []));

/** In what order items take from the same ware at home. The planner and the list must have the same one. */
export const byName = (a: { readonly name: string }, b: { readonly name: string }) => (a.name < b.name ? -1 : 1);

/**
 * The one that the item is, or else one that it can be made with.
 * shortcut: only the first one, so with both "grädde" and "vispgrädde" at home a bit too much is bought. Take from all of them if anybody writes that.
 */
export const stockedFor = <Ware extends WareToUseUp>({ name }: Pick<ShoppingItem, "name">, stock: readonly Ware[]): Ware | undefined =>
  stock.find((ware) => ware.name === name) ?? stock.find((ware) => isUsedBy({ ware: ware.name, item: name }));

/** With what one package of ours has of each unit, in the same way as when the package is priced. undefined when the units cannot be compared. */
function converted(quantity: Quantity, to: Unit, name: string): number | undefined {
  const { amount, unit } = inBaseUnit(quantity);
  if (unit === to) return amount;
  const packsPer = estimatedPrices.get(name)?.packsPer;
  const [from, into] = [packsPer?.get(unit), packsPer?.get(to)];
  return from && into ? (amount * from) / into : undefined;
}

/** How much the item needs of the unit, for each of its quantities. The unit is one from inBaseUnit. */
export const neededIn = (unit: Unit, { name, quantities }: ShoppingItem): readonly (number | undefined)[] => quantities.map((quantity) => converted(quantity, unit, name));
export const sumOfKnown = (amounts: readonly (number | undefined)[]) => amounts.reduce<number>((sum, amount) => sum + (amount ?? 0), 0);

/** The part that is left to buy. Nobody buys more for a hundredth, and "1/3 l" is saved as 0.33. */
export const partToBuy = (needed: number, left: number) => (needed - left <= needed / 100 ? 0 : 1 - left / needed);

/** What is left to buy of an item, and what is left at home after it. */
function taken(item: ShoppingItem, atHome: Quantity): { readonly item: ShoppingItem | undefined; readonly left: number } {
  const needs = neededIn(atHome.unit, item).map((need, index) => ({ need, quantity: item.quantities[index] }));
  if (sumOfKnown(needs.map(({ need }) => need)) === 0) return { item: { ...item, isPartlyAtHome: true }, left: atHome.amount };
  let left = atHome.amount;
  // A can at home is one of the cans, before it is some of the grams.
  const isConverted = ({ quantity }: (typeof needs)[number]) => Number(quantity && inBaseUnit(quantity).unit !== atHome.unit);
  const quantities = needs.toSorted((a, b) => isConverted(a) - isConverted(b)).flatMap(({ need, quantity }) => {
    if (!quantity || need === undefined) return quantity ?? [];
    const part = partToBuy(need, left);
    left = Math.max(0, left - need);
    return { ...quantity, amount: quantity.amount * part };
  });
  const toBuy: ShoppingItem = { ...item, quantities: addedQuantities(quantities), ...(needs.some(({ need }) => need === undefined) && { isPartlyAtHome: true }) };
  if (toBuy.quantities.length > 0) return { item: toBuy, left };
  // Nobody knows if a pinch more is there too.
  return { item: item.hasUnmeasured ? { ...toBuy, isPartlyAtHome: true } : undefined, left };
}

/** What to buy when some of it is at home, and what is left there when the recipes are made. */
export function withoutStock(items: readonly ShoppingItem[], stock: Stock): { readonly items: readonly ShoppingItem[]; readonly stock: Stock } {
  const left = stock.map(inBase);
  const leftOf = (item: ShoppingItem): ShoppingItem | undefined => {
    const ware = stockedFor(item, left);
    if (!ware) return item;
    if (!ware.quantity) return { ...item, isPartlyAtHome: true };
    const after = taken(item, ware.quantity);
    ware.quantity = { ...ware.quantity, amount: after.left };
    return after.item;
  };
  const toBuy = new Map(items.toSorted(byName).map((item) => [item, leftOf(item)]));
  return { items: items.flatMap((item) => toBuy.get(item) ?? []), stock: left };
}
