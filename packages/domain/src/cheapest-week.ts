import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { tooManyOfSame } from "./main-ware.ts";
import { kindsOf, possibleNext, type WeekToFill } from "./possible-next.ts";
import { recipeCost } from "./recipe-cost.ts";
import { hasWishedStyle } from "./style-wish.ts";
import { weekKronor } from "./week-kronor.ts";

type Week = readonly PlannableRecipe[];

/** Each is more than all that comes after it, and the last but one is more than any week costs. What is left over only decides between weeks with the same sum. */
const [sameMainWare, withoutStyle, withoutLunchboxDish, withoutPrice, leftOver] = [1e9, 1e8, 1e7, 1e6, 1e-4];

/** The lower the better: different main wares first, then the chosen style, a sum that has everything in it, the lowest sum, and the least left over. */
function scoring(recipes: Week, request: SuggestionRequest) {
  const kronorOf = weekKronor(recipes, request);
  const penalties = new Map(
    recipes.map((recipe) => [recipe, (hasWishedStyle(recipe, request.styles) ? 0 : withoutStyle) + (recipeCost(recipe, request.portions).withoutPrice > 0 ? withoutPrice : 0)]),
  );
  return (week: Week): number => {
    const { kronor, freshLeft, lacksLunchboxDish } = kronorOf(week);
    const start = tooManyOfSame(week) * sameMainWare + kronor + freshLeft * leftOver + (lacksLunchboxDish ? withoutLunchboxDish : 0);
    return week.reduce((sum, recipe) => sum + (penalties.get(recipe) ?? 0), start);
  };
}

/** The first of those with the lowest score. */
const choosing = (scoreOf: (week: Week) => number) => (weeks: readonly Week[]) =>
  weeks.map((week) => ({ week, score: scoreOf(week) })).reduce<{ week: Week; score: number } | undefined>((best, each) => (best && best.score <= each.score ? best : each), undefined)?.week;

/** So that many recipes do not make the phone slow. */
const mostStarts = 70;

type Others = (week: Week) => Week;

/** The weeks where one recipe is another with the same kinds of food, so that the week still has the chosen numbers. */
function oneChanged(recipes: Week, toFill: WeekToFill, others: Others) {
  const typesOf = new Map(recipes.map((recipe) => [recipe, String(kindsOf(recipe, toFill))]));
  return (week: Week) => week.flatMap((before, place) => others(week).filter((recipe) => typesOf.get(recipe) === typesOf.get(before)).map((recipe) => week.with(place, recipe)));
}

/**
 * The week with the lowest sum for the whole shopping list. Starts from the given week too, so it never repeats a main ware more than that one.
 * shortcut: starts from each of the best recipes and changes one at a time, since there are too many weeks to try them all. Try pairs too if somebody finds a cheaper week by hand, and do it in a worker if the phone stops for long with many hundred recipes.
 */
export function cheapestWeek(recipes: Week, request: SuggestionRequest & WeekToFill, known: Week): Week {
  const bestOf = choosing(scoring(recipes, request));
  const others: Others = (week) => recipes.filter((recipe) => !week.includes(recipe));
  const filled = (week: Week): Week => {
    if (week.length === request.dinners) return week;
    const longer = bestOf(possibleNext(others(week), week, request).map((recipe) => [...week, recipe]));
    return longer ? filled(longer) : week;
  };
  const withOneChanged = oneChanged(recipes, request, others);
  const tried = new Set<string>();
  const improved = (week: Week): Week => {
    // Many starts lead to the same week, and from there to the same end.
    const ids = String(week.map(({ id }) => id).toSorted());
    if (tried.has(ids)) return week;
    tried.add(ids);
    const best = bestOf([week, ...withOneChanged(week)]);
    return best && best !== week ? improved(best) : week;
  };
  const starts = possibleNext(recipes, [], request).slice(0, mostStarts).map((first) => filled([first]));
  return bestOf([...starts, known].map(improved)) ?? known;
}
