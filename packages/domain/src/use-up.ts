import type { SuggestionRequest } from "./candidates.ts";
import type { TagRow } from "./food-types.ts";
import { isUsedBy } from "./is-used-by.ts";
import { itemsIn, type RecipeToBuy } from "./recipe-cost.ts";
import { measuredIn, neededIn, stockedFor, sumOfKnown } from "./stock.ts";

interface WithRows {
  readonly ingredients: readonly TagRow[];
}

/** Those of the wares that the recipe uses. */
export const usesOf = ({ ingredients }: WithRows, wares: readonly string[]): readonly string[] =>
  wares.filter((ware) => ingredients.some((row) => row.status === "clear" && isUsedBy({ ware, item: row.item })));

/** Reads the rows of a recipe only once, since the planner compares very many weeks. */
export function usingUp(wares: readonly string[] = []) {
  const known = new Map<WithRows, readonly string[]>();
  const usesIn = (recipe: WithRows): readonly string[] => {
    const uses = known.get(recipe) ?? usesOf(recipe, wares);
    known.set(recipe, uses);
    return uses;
  };
  const unusedIn = (dishes: readonly WithRows[]): readonly string[] => {
    if (wares.length === 0) return wares;
    const used = new Set(dishes.flatMap(usesIn));
    return wares.filter((ware) => !used.has(ware));
  };
  /** How many of the unused ones the recipe uses. */
  const countIn = (recipe: WithRows, unused: readonly string[]) => (unused.length === 0 ? 0 : usesIn(recipe).filter((ware) => unused.includes(ware)).length);
  return { unusedIn, countIn };
}

type Amounts = Pick<SuggestionRequest, "useUp" | "stock" | "portions" | "lunchboxes">;

/** Reads the rows of a recipe only once. undefined when it is not certain how much of the ware the recipe needs. */
function needing({ stock = [], portions }: Amounts) {
  const known = new Map<RecipeToBuy, readonly (number | undefined)[]>();
  const wares = measuredIn(stock);
  const readNeeds = (recipe: RecipeToBuy) => {
    const items = itemsIn(recipe, portions);
    const needOf = (ware: (typeof wares)[number]) => {
      const amounts = items.filter((item) => stockedFor(item, wares) === ware).flatMap((item) => (item.quantities.length > 0 ? neededIn(ware.quantity.unit, item) : [undefined]));
      return amounts.includes(undefined) ? undefined : sumOfKnown(amounts);
    };
    return wares.map(needOf);
  };
  const needsIn = (recipe: RecipeToBuy) => {
    const needs = known.get(recipe) ?? (wares.length > 0 ? readNeeds(recipe) : []);
    known.set(recipe, needs);
    return needs;
  };
  return { wares, needsIn };
}

/** How many of the wares that a recipe would use up after the others: those that none of them uses, and those that there is enough left of for this one too. */
export function usesMoreOf(request: Amounts) {
  const { unusedIn, countIn } = usingUp(request.useUp);
  const { wares, needsIn } = needing(request);
  // As if the dish got all the lunch boxes, since nobody knows yet which one does.
  const withLunchboxes = 1 + request.lunchboxes / request.portions;
  return (week: readonly RecipeToBuy[]) => {
    const unused = unusedIn(week);
    const used = week.map(needsIn);
    const left = wares.map(({ name, quantity }, index) => (unused.includes(name) ? 0 : quantity.amount - used.reduce((sum, needs) => sum + (needs[index] ?? Infinity), 0)));
    const hasEnough = (need: number | undefined, index: number) => need !== undefined && need > 0 && need * withLunchboxes <= (left[index] ?? 0) + 1e-6;
    const counts = new Map<RecipeToBuy, number>();
    return (recipe: RecipeToBuy): number => {
      const count = counts.get(recipe) ?? countIn(recipe, unused) + needsIn(recipe).filter(hasEnough).length;
      counts.set(recipe, count);
      return count;
    };
  };
}

/** Those of the wares that a dish uses. */
export function usedIn(dishes: readonly WithRows[], wares: readonly string[]): readonly string[] {
  const unused = usingUp(wares).unusedIn(dishes);
  return wares.filter((ware) => !unused.includes(ware));
}

/** The ids of the first dish for each ware. The others can wait. */
export function dishesToUseUp(dishes: readonly (WithRows & { readonly id: string })[], wares: readonly string[]): readonly string[] {
  const { unusedIn, countIn } = usingUp(wares);
  return dishes.filter((dish, index) => countIn(dish, unusedIn(dishes.slice(0, index))) > 0).map(({ id }) => id);
}
