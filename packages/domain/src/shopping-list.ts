import { addedQuantities, inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import { estimatedPrices } from "./prices.ts";
import { type Product, productFor, shopGroups } from "./products.ts";
import { shelfFor } from "./shelf-for.ts";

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
  /** The household wants it without saying how much, and we have no package of our own. Then one of the store's is right, whatever its size. */
  readonly isAnyPack?: boolean;
  /** Only the household wants it, so "2 kaffe" is two packages. In a recipe two of something are pieces. */
  readonly isOwn?: true;
  /** The household has some of it at home, but nobody knows if it is enough. */
  readonly isPartlyAtHome?: true;
}

/** What to buy for the recipes, in the order of the shop. With only a part of the week, week has all its rows, so that a ware keeps its name when a day has passed. */
export function shoppingList(rows: readonly ShoppingRow[], week = rows): readonly ShoppingItem[] {
  const needs = withoutChoices(rows.flatMap(wantedIn), week.flatMap(wantedIn).flatMap(certainIn));
  const products = new Map(needs.map(({ product }) => [product.name, product]));
  return [...products.values()].sort(inShopOrder).map((product) => {
    const quantities = needs.filter((need) => need.product.name === product.name).map(({ quantity }) => quantity);
    const measured = quantities.filter((quantity) => quantity !== undefined);
    return { ...product, quantities: addedQuantities(measured), hasUnmeasured: measured.length < quantities.length };
  });
}

/** From the tap. "Mineralvatten" is another thing. */
export const isTapWater = (name: string) => /^(?:(?:kallt|iskallt|ljummet|fingervarmt|varmt|kokande|kokhett|hett) |is|pasta)?vatten$/u.test(name);

/** "salt och svartpeppar" is two products, but one amount for two does not say how much of each. */
function namesIn({ item, amount }: ShoppingRow): readonly string[] {
  const name = item.trim().toLowerCase().replace(/\s+/gu, " ");
  return (amount ? [name] : name.split(" och ")).filter((each) => !isTapWater(each));
}

const freshHerbs = new Set(["basilika", "dill", "gräslök", "koriander", "persilja"]);
/** How fresh herbs are measured. A spoon can be of dried ones. */
const freshUnits = new Set<Unit | null>(["kruka", "knippe", "g", "hg", "kg"]);

/** Under the name that the list has for it. */
export function productOf(name: string, unit: Unit | null): Product {
  const exact = freshHerbs.has(name) && freshUnits.has(unit) ? `färsk ${name}` : name;
  return productFor(exact) ?? { name, group: shelfFor(exact) };
}

/** Only the thing itself when there is nothing to choose between. */
const alternativesIn = (name: string, unit: Unit | null) => name.split(" eller ").map((each) => productOf(each, unit));

interface Wanted {
  readonly name: string;
  readonly alternatives: readonly Product[];
  readonly quantity: Quantity | undefined;
}
type Need = Pick<Wanted, "quantity"> & { readonly product: Product };

const wantedIn = (row: ShoppingRow): readonly Wanted[] => namesIn(row).map((name) => ({ name, alternatives: alternativesIn(name, row.unit), quantity: quantityOf(row) }));

const certainIn = ({ alternatives: [product, ...others], quantity }: Wanted): readonly Need[] => (product && others.length === 0 ? [{ product, quantity }] : []);

/** What is bought anyway is enough for "smör eller margarin". Otherwise it stays as it is written, where the first known one is found, or else probably is. */
function withoutChoices(wanted: readonly Wanted[], certain: readonly Need[]): readonly Need[] {
  return wanted.map(({ name, alternatives, quantity }) => {
    const known = alternatives.find((each) => productFor(each.name)) ?? alternatives.find((each) => each.group !== "other");
    const group = known?.group ?? "other";
    const asWritten = alternatives.length === 1 ? alternatives[0] : undefined;
    return { product: asWritten ?? alternatives.find((each) => canAddTo(each, quantity, certain)) ?? { name, group }, quantity };
  });
}

/** Not "2 skivor" to "140 g", since the whole ware would lose its price. */
function canAddTo({ name }: Product, quantity: Quantity | undefined, certain: readonly Need[]): boolean {
  const same = certain.filter(({ product }) => product.name === name);
  if (!quantity) return same.length > 0;
  const { unit } = inBaseUnit(quantity);
  return same.some((need) => estimatedPrices.get(name)?.packsPer.has(unit) || (need.quantity && inBaseUnit(need.quantity).unit === unit));
}

const quantityOf = ({ amount, unit }: ShoppingRow): Quantity | undefined => (amount && unit ? { amount, unit } : undefined);

export const inShopOrder = (a: Product, b: Product) => shopGroups.indexOf(a.group) - shopGroups.indexOf(b.group) || a.name.localeCompare(b.name, "sv");
