import type { PlannableRecipe } from "./candidates.ts";
import { canReplaceIn } from "./frequency.ts";
import { countedResorts, type WeekToFill } from "./possible-next.ts";

export type Week = readonly PlannableRecipe[];

export interface LowWeeks {
  readonly lowest: Week;
  readonly ends: readonly Week[];
}

/** The first of those with the lowest score. */
export const choosing = (scoreOf: (week: Week) => number) => (weeks: readonly Week[]) =>
  weeks.map((week) => ({ week, score: scoreOf(week) })).reduce<{ week: Week; score: number } | undefined>((best, each) => (best && best.score <= each.score ? best : each), undefined)?.week;

export const othersIn = (recipes: Week) => (week: Week): Week => recipes.filter((recipe) => !week.includes(recipe));

/** The weeks where one recipe is another, so that the week still has the chosen numbers. */
function oneChanged(recipes: Week, toFill: WeekToFill) {
  const others = othersIn(recipes);
  const resortsOf = new Map(recipes.map((recipe) => [recipe, String(countedResorts(recipe, toFill.exactly))]));
  return (week: Week) => {
    const canReplace = canReplaceIn(week, toFill.frequencies);
    return week.flatMap((before, place) => (before.id === toFill.weekendDish ? [] : others(week)).filter((recipe) => resortsOf.get(recipe) === resortsOf.get(before) && canReplace(before, recipe)).map((recipe) => week.with(place, recipe)));
  };
}

interface Search {
  readonly recipes: Week;
  readonly toFill: WeekToFill;
  /** The lower the better. */
  readonly scoreOf: (week: Week) => number;
}

/** Changes one recipe at a time for as long as the week gets better. */
export function improving({ recipes, toFill, scoreOf }: Search) {
  const bestOf = choosing(scoreOf);
  const changed = oneChanged(recipes, toFill);
  const tried = new Set<string>();
  const improved = (week: Week): Week => {
    // Many starts lead to the same week, and from there to the same end.
    const ids = String(week.map(({ id }) => id).toSorted());
    if (tried.has(ids)) return week;
    tried.add(ids);
    const best = bestOf([week, ...changed(week)]);
    return best && best !== week ? improved(best) : week;
  };
  return improved;
}
