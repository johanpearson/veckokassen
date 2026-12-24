import { addedQuantities, type Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import { type Product, productFor, shopGroups } from "./products.ts";

/** An ingredient as a recipe has it. Both are null when there is no amount. */
export interface ShoppingRow {
  readonly item: string;
  readonly amount: number | null;
  readonly unit: Unit | null;
}

export interface ShoppingItem extends Product {
  /** More than one when they cannot be added for certain, as in 500 g and 1 st. Empty when no recipe has an amount. */
  readonly quantities: readonly Quantity[];
  /** Whether a recipe needs it without saying how much, so that the quantities are not all. */
  readonly hasUnmeasured: boolean;
}

/** What to buy for the recipes, in the order of the shop. */
export function shoppingList(rows: readonly ShoppingRow[]): readonly ShoppingItem[] {
  const needs = rows.flatMap((row) => namesIn(row).map((name) => ({ product: toBuy(name), quantity: quantityOf(row) })));
  const products = new Map(needs.map(({ product }) => [product.name, product]));
  return [...products.values()].sort(inShopOrder).map((product) => {
    const quantities = needs.filter((need) => need.product.name === product.name).map(({ quantity }) => quantity);
    const measured = quantities.filter((quantity) => quantity !== undefined);
    return { ...product, quantities: addedQuantities(measured), hasUnmeasured: measured.length < quantities.length };
  });
}

/** From the tap. "Mineralvatten" is another thing. */
const isTapWater = (name: string) => /^(?:(?:kallt|iskallt|ljummet|fingervarmt|varmt|kokande|kokhett|hett) |is|pasta)?vatten$/u.test(name);

/** "salt och svartpeppar" is two products, but one amount for two does not say how much of each. */
function namesIn({ item, amount }: ShoppingRow): readonly string[] {
  const name = item.trim().toLowerCase().replace(/\s+/gu, " ");
  return (amount ? [name] : name.split(" och ")).filter((each) => !isTapWater(each));
}

/** Alternatives, as in "smör eller margarin", stay as they are written. They are found where the first known one is. */
function toBuy(name: string): Product {
  const known = productFor(name);
  if (known) return known;
  const alternative = name.split(" eller ").map(productFor).find(Boolean);
  return { name, group: alternative?.group ?? "other" };
}

const quantityOf = ({ amount, unit }: ShoppingRow): Quantity | undefined => (amount && unit ? { amount, unit } : undefined);

const inShopOrder = (a: Product, b: Product) => shopGroups.indexOf(a.group) - shopGroups.indexOf(b.group) || a.name.localeCompare(b.name, "sv");
