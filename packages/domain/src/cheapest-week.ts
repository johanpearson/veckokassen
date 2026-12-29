import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { scoringNear } from "./near-cheapest.ts";
import { kindsOf, possibleNext, type WeekToFill } from "./possible-next.ts";
import { pricing } from "./week-price.ts";

type Week = readonly PlannableRecipe[];

/** The first of those with the lowest score. */
const choosing = (scoreOf: (week: Week) => number) => (weeks: readonly Week[]) =>
  weeks.map((week) => ({ week, score: scoreOf(week) })).reduce<{ week: Week; score: number } | undefined>((best, each) => (best && best.score <= each.score ? best : each), undefined)?.week;

/** So that many recipes do not make the phone slow. With 24 made up banks of about 80 recipes, more starts gave the same weeks. */
const mostStarts = 30;

type Others = (week: Week) => Week;

/** The weeks where one recipe is another with the same kinds of food, so that the week still has the chosen numbers. */
function oneChanged(recipes: Week, toFill: WeekToFill, others: Others) {
  const typesOf = new Map(recipes.map((recipe) => [recipe, String(kindsOf(recipe, toFill))]));
  return (week: Week) => week.flatMap((before, place) => others(week).filter((recipe) => typesOf.get(recipe) === typesOf.get(before)).map((recipe) => week.with(place, recipe)));
}

/** Changes one recipe at a time for as long as the week gets better. */
function improving(bestOf: ReturnType<typeof choosing>, changed: (week: Week) => readonly Week[]) {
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

/**
 * The week with the lowest sum for the whole shopping list, or one that costs nearly the same and has more hearts. Starts from the given week too, so it never repeats a main ware more than that one.
 * shortcut: starts from each of the best recipes and changes one at a time, since there are too many weeks to try them all. Try pairs too if somebody finds a cheaper week by hand, and do it in a worker if the phone stops for long with many hundred recipes.
 */
export function cheapestWeek(recipes: Week, request: SuggestionRequest & WeekToFill, known: Week): Week {
  const priced = pricing(recipes, request);
  const bestOf = choosing((week) => {
    const { penalty, kronor } = priced(week);
    return penalty + kronor;
  });
  const others: Others = (week) => recipes.filter((recipe) => !week.includes(recipe));
  const filled = (week: Week): Week => {
    if (week.length === request.dinners) return week;
    const longer = bestOf(possibleNext(others(week), week, request).map((recipe) => [...week, recipe]));
    return longer ? filled(longer) : week;
  };
  const changed = oneChanged(recipes, request, others);
  const starts = possibleNext(recipes, [], request).slice(0, mostStarts).map((first) => filled([first]));
  const ends = [...starts, known].map(improving(bestOf, changed));
  const cheapest = bestOf(ends) ?? known;
  const nearScore = scoringNear(priced(cheapest), { priced, ...request });
  const near = choosing(nearScore);
  const chosen = near([cheapest, ...ends].map(improving(near, changed))) ?? cheapest;
  return nearScore(chosen) === Infinity ? cheapest : chosen;
}
