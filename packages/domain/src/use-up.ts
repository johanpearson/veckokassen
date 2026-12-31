import type { TagRow } from "./food-types.ts";
import { isUsedBy } from "./is-used-by.ts";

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

/** The ids of the first dish for each ware. The others can wait. */
export function dishesToUseUp(dishes: readonly (WithRows & { readonly id: string })[], wares: readonly string[]): readonly string[] {
  const { unusedIn, countIn } = usingUp(wares);
  return dishes.filter((dish, index) => countIn(dish, unusedIn(dishes.slice(0, index))) > 0).map(({ id }) => id);
}
