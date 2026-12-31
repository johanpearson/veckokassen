import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { lunchboxesIn } from "./lunchboxes.ts";
import { packsUsed } from "./packs-used.ts";
import { packsNeeded } from "./purchase.ts";
import { freshWares } from "./fresh-wares.ts";
import { itemsIn } from "./recipe-cost.ts";
import type { ShoppingItem } from "./shopping-list.ts";
import { type ComparedProduct, ownPurchaseIn, productsFor, type StoreWithPrices } from "./store-purchase.ts";
import { type FromStock, weekStock } from "./week-stock.ts";

interface Ware {
  /** Where its packages start in the list of all packages. Much faster than its name, and the planner compares very many weeks. */
  readonly first: number;
  /** For one of our own packages, what the household has paid or else our own estimate. */
  readonly price: number;
  /** For so many of each of the store's packages, in the same order as in Need. Infinity when the household cannot get any of the prices. */
  readonly kronorFor: readonly ((packs: number) => number)[];
}

/** What a recipe needs of one ware. */
interface Need {
  readonly ware: Ware;
  /** Of our own package and then of each of the store's. Not whole ones, since another recipe can use the rest. */
  readonly packs: readonly number[];
  /** Our own packages of a fresh ware with a certain amount, or else 0. */
  readonly freshPacks: number;
  /** undefined when the household has not said that there is any at home. */
  readonly fromStock: FromStock;
}

/** Not one more for a rounding error, as in packsNeeded. */
const wholePacks = (packs: number) => Math.ceil(packs - 1e-6);
const restOf = (packs: number) => Math.max(0, wholePacks(packs) - packs);

/** The same few numbers are asked for all the time. */
function remembering({ paidFor }: ComparedProduct): (packs: number) => number {
  const known: number[] = [];
  return (packs) => (known[packs] ??= paidFor(packs)?.kronor ?? Infinity);
}

function wareList(store: StoreWithPrices | undefined) {
  const wares = new Map<string, Ware>();
  let packages = 0;
  const wareOf = (item: ShoppingItem, price: number) => {
    const known = wares.get(item.name);
    if (known) return known;
    const ware = { first: packages, price, kronorFor: productsFor(item, store).map(remembering) };
    wares.set(item.name, ware);
    packages += 1 + ware.kronorFor.length;
    return ware;
  };
  return { wareOf, count: () => packages };
}

/** For whole packages of the cheapest product, as in purchaseIn. */
function kronorIn(packs: Float64Array, { first, price, kronorFor }: Ware): number {
  let lowest = Infinity;
  for (let index = 0; index < kronorFor.length; index += 1) lowest = Math.min(lowest, kronorFor[index]?.(wholePacks(packs[first + index + 1] ?? 0)) ?? Infinity);
  return lowest === Infinity ? wholePacks(packs[first] ?? 0) * price : lowest;
}

/** Adds what the recipes need. The arrays are only zeros before and after, and are used again since there are very many weeks. */
function sumsIn(count: number, { takeFor }: Pick<ReturnType<typeof weekStock>, "takeFor">) {
  const packs = new Float64Array(count);
  const fresh = new Float64Array(count);
  const add = ({ ware: { first }, packs: more, freshPacks, fromStock }: Need) => {
    const part = fromStock?.taker.part ?? 1;
    for (let index = 0; index < more.length; index += 1) packs[first + index] = (packs[first + index] ?? 0) + (more[index] ?? 0) * part;
    fresh[first] = (fresh[first] ?? 0) + freshPacks * part;
  };
  const take = (sum: { kronor: number; freshLeft: number }, { ware, packs: { length } }: Need) => {
    const { first, price } = ware;
    // Counted already, for another recipe.
    if (packs[first] === 0) return;
    sum.kronor += kronorIn(packs, ware);
    sum.freshLeft += restOf(fresh[first] ?? 0) * price;
    for (let index = 0; index < length; index += 1) packs[first + index] = 0;
    fresh[first] = 0;
  };
  return (dishes: readonly (readonly Need[])[]): WeekKronor => {
    const sum = { kronor: 0, freshLeft: 0 };
    takeFor(dishes);
    for (const needs of dishes) needs.forEach(add);
    for (const needs of dishes) needs.forEach((need) => take(sum, need));
    return sum;
  };
}

export interface WeekKronor {
  /** For whole packages, without the wares that have no price. A package that two recipes share is counted once. */
  readonly kronor: number;
  /** What the rest of the fresh wares in the opened packages is worth. */
  readonly freshLeft: number;
}

/** Counts what weeks of these recipes cost. A dish on the weekend that may cost more is taken off, as it is without lunch boxes. With them it would be free to put them all there. Reads the rows only once for each number of lunch boxes. */
export function weekKronor(recipes: readonly PlannableRecipe[], { portions, lunchboxes, store, weekendDish, stock }: Pick<SuggestionRequest, "portions" | "lunchboxes" | "store" | "weekendDish" | "stock">): (week: readonly PlannableRecipe[]) => WeekKronor {
  const inStock = weekStock(stock);
  const { wareOf, count } = wareList(store);
  const needsOf = (recipe: PlannableRecipe, extra: number): readonly Need[] =>
    itemsIn(recipe, portions + extra).flatMap(inStock.splitFor).flatMap(({ item, fromStock }) => {
      const purchase = ownPurchaseIn(item, store);
      if (!purchase) return [];
      const { price, packs: used } = packsUsed(purchase);
      const packs = [used, ...productsFor(item, store).map((product) => packsNeeded(item, product).needed)];
      return [{ ware: wareOf(item, price), packs, fromStock, freshPacks: freshWares.has(item.name) && !item.hasUnmeasured ? used : 0 }];
    });
  /** By the number of lunch boxes. All the wares are in the first one, so count is right before the others are read. */
  const dishOf = (recipe: PlannableRecipe) => {
    const known = [needsOf(recipe, 0)];
    return { id: recipe.id, isSuitable: recipe.tags.includes("matlåda"), needsWith: (extra: number) => (known[extra] ??= needsOf(recipe, extra)) };
  };
  const dishes = new Map(recipes.map((recipe) => [recipe, dishOf(recipe)]));
  const sumOf = sumsIn(count(), inStock);

  return (week) => {
    // A suggested week is saved by id, and the lunch boxes are spread in the order of the week.
    const chosen = week.flatMap((recipe) => dishes.get(recipe) ?? []).sort((a, b) => (a.id < b.id ? -1 : 1));
    const { inDish } = lunchboxesIn(lunchboxes, chosen);
    const all = sumOf(chosen.map(({ id, needsWith }) => needsWith(inDish.get(id) ?? 0)));
    if (weekendDish === undefined) return all;
    const alone = sumOf(chosen.filter(({ id }) => id === weekendDish).map(({ needsWith }) => needsWith(0)));
    return { kronor: all.kronor - alone.kronor, freshLeft: all.freshLeft - alone.freshLeft };
  };
}
