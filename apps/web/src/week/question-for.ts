import { candidatesFor, type CountedType, countedTypes, typeCounts } from "@veckokassen/domain";
import { isReserve } from "../recipes/is-reserve";
import { isNew } from "../recipes/receptapi";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { requestWithout } from "./suggestion-for";
import type { Week } from "./use-week";
import type { LoadedWeek } from "./week-recipes";

/** The week and those to change to, see suggest in packages/domain. */
const enough = 12;
/** As many as there are places for among the suggestions, see hasPlace in packages/domain. */
const enoughNew = 3;
/** Each one is a call of the day's 100. */
const maxTypes = 3;

interface Asked {
  readonly week: Pick<Week, "name"> & Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly swappedOut: readonly string[];
  readonly now: number;
}

/** What to fetch from ReceptAPI. */
export interface Question {
  /** Those that the week lacks first. */
  readonly types: readonly CountedType[];
  /** How many recipes that can be suggested. */
  readonly count: number;
}

/** undefined when there are enough recipes that follow the choices, without the reserve and last week's, and enough of them are new. */
export function questionFor({ week, recipes, swappedOut, now }: Asked): Question | undefined {
  const { name, plan, lastWeekIds } = week;
  const others = recipes.filter((recipe) => !isReserve(recipe) && !lastWeekIds.includes(recipe.id));
  const usable = candidatesFor(requestWithout({ week, recipes: others, seed: 0, swappedOut }));
  const newIds = new Set(others.filter((recipe) => isNew(recipe, now)).map(({ id }) => id));
  const lacking = new Map(typeCounts(usable, plan).map(({ type, count, wanted }) => [type, Math.max(0, wanted - count)]));
  const lack = (type: CountedType) => lacking.get(type) ?? 0;
  const count = Math.max(enough - usable.length, enoughNew - usable.filter(({ id }) => newIds.has(id)).length, ...lacking.values());
  if (count <= 0) return undefined;

  const chosen = countedTypes.filter((type) => plan[type]);
  const isFull = chosen.reduce((sum, type) => sum + (plan[type] ?? 0), 0) >= plan.dinners;
  const possible = isFull ? chosen : countedTypes.filter((type) => plan[type] !== 0);
  // Another first one each week, so that all of them get their turn.
  const first = Number(name.slice(-2)) % possible.length || 0;
  const inTurn = [...possible.slice(first), ...possible.slice(0, first)];
  return { types: inTurn.toSorted((a, b) => lack(b) - lack(a)).slice(0, maxTypes), count };
}
