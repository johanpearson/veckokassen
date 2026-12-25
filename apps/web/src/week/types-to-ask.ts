import { candidatesFor, type CountedType, countedTypes } from "@veckokassen/domain";
import { isNew } from "../recipes/receptapi";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { requestWithout } from "./suggestion-for";
import type { Week } from "./use-week";
import type { LoadedWeek } from "./week-recipes";

/** As many as there are places for among the suggestions, see hasPlace in packages/domain. */
const enough = 3;
/** Each one is a call of the day's 100. */
const maxTypes = 3;

interface Asked {
  readonly week: Pick<Week, "name"> & Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly swappedOut: readonly string[];
  readonly now: number;
}

/** The kinds of food to fetch new recipes for. None when there are enough new ones that follow the choices. */
export function typesToAsk({ week, recipes, swappedOut, now }: Asked): readonly CountedType[] {
  const { name, plan, lastWeekIds } = week;
  const news = recipes.filter((recipe) => isNew(recipe, now) && !lastWeekIds.includes(recipe.id));
  if (candidatesFor(requestWithout({ week, recipes: news, seed: 0, swappedOut })).length >= enough) return [];
  const chosen = countedTypes.filter((type) => plan[type]);
  const isFull = chosen.reduce((sum, type) => sum + (plan[type] ?? 0), 0) >= plan.dinners;
  const possible = isFull ? chosen : countedTypes.filter((type) => plan[type] !== 0);
  // Another first one each week, so that all of them get their turn.
  const first = Number(name.slice(-2)) % possible.length || 0;
  return [...possible.slice(first), ...possible.slice(0, first)].slice(0, maxTypes);
}
