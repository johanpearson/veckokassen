import { candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { limitedTypes, type Tagged } from "./frequency.ts";
import { tooManyOfSame } from "./main-ware.ts";
import { recipeCost } from "./recipe-cost.ts";

/** The ids of the recipes. */
export interface CheaperSwap {
  readonly from: string;
  readonly to: string;
  /** How much less the whole shopping list costs. */
  readonly kronor: number;
}

interface WeekToLower {
  readonly week: readonly string[];
  /** What the shopping list costs with these recipes. undefined when the sum cannot be compared, since something is missing in it. */
  readonly kronorFor: (week: readonly string[]) => number | undefined;
}

const most = 3;

/** The swaps that lower the sum the most, those to the reserve last, each counted alone. They follow the choices, do not repeat a main ware more, and the week still has the chosen number of each kind of food. */
export function cheaperSwaps(request: SuggestionRequest, { week, kronorFor }: WeekToLower): readonly CheaperSwap[] {
  const now = kronorFor(week) ?? 0;
  const candidates = candidatesFor(request).filter((recipe) => recipe.weeksAgo !== 1 && !week.includes(recipe.id) && recipeCost(recipe, request.portions).withoutPrice === 0);
  // A kind that the household wants none of can go.
  const typesOf = (recipe: Tagged) => String(limitedTypes(recipe, request.frequencies).filter((type) => request.frequencies[type] !== 0));
  const fitting = (before: Tagged) => candidates.filter((recipe) => typesOf(recipe) === typesOf(before));
  const recipesIn = (ids: readonly string[]) => request.recipes.filter(({ id }) => ids.includes(id));
  const tooManyNow = tooManyOfSame(recipesIn(week));
  const isVaried = (from: string, to: PlannableRecipe) => tooManyOfSame([...recipesIn(week.filter((id) => id !== from)), to]) <= tooManyNow;
  const swapsFrom = (from: string) =>
    recipesIn([from]).flatMap(fitting).filter((to) => isVaried(from, to)).map(({ id: to }) => ({ from, to, kronor: now - (kronorFor([...week.filter((id) => id !== from), to]) ?? now) }));
  const reserves = new Set(candidates.filter(({ isReserve }) => isReserve).map(({ id }) => id));
  const found = week
    .flatMap(swapsFrom)
    .filter(({ kronor }) => kronor > 0)
    .sort((a, b) => Number(reserves.has(a.to)) - Number(reserves.has(b.to)) || b.kronor - a.kronor);
  const chosen: CheaperSwap[] = [];
  for (const swap of found) if (!chosen.some(({ from, to }) => from === swap.from || to === swap.to)) chosen.push(swap);
  return chosen.slice(0, most);
}
