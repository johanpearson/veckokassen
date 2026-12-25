import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { limitedTypes } from "./frequency.ts";
import { possibleNext } from "./possible-next.ts";
import { recipeCost } from "./recipe-cost.ts";
import { hasWishedStyle } from "./style-wish.ts";
import { weekKronor } from "./week-kronor.ts";

type Week = readonly PlannableRecipe[];

/** Each is more than all that comes after it, and the last is more than any week costs. */
const [withoutStyle, withoutLunchboxDish, withoutPrice] = [1e8, 1e7, 1e6];

/** The lower the better: the chosen style first, then a sum that has everything in it, and then the lowest sum. */
function scoring(recipes: Week, request: SuggestionRequest) {
  const kronorOf = weekKronor(recipes, request);
  const penalties = new Map(
    recipes.map((recipe) => [recipe, (hasWishedStyle(recipe, request.styles) ? 0 : withoutStyle) + (recipeCost(recipe, request.portions).withoutPrice > 0 ? withoutPrice : 0)]),
  );
  return (week: Week): number => {
    const { kronor, lacksLunchboxDish } = kronorOf(week);
    return week.reduce((sum, recipe) => sum + (penalties.get(recipe) ?? 0), kronor + (lacksLunchboxDish ? withoutLunchboxDish : 0));
  };
}

/** The first of those with the lowest score. */
const choosing = (scoreOf: (week: Week) => number) => (weeks: readonly Week[]) =>
  weeks.map((week) => ({ week, score: scoreOf(week) })).reduce<{ week: Week; score: number } | undefined>((best, each) => (best && best.score <= each.score ? best : each), undefined)?.week;

/** So that many recipes do not make the phone slow. */
const mostStarts = 70;

type Others = (week: Week) => Week;

/** The weeks where one recipe is another with the same kinds of food, so that the week still has the chosen numbers. */
function oneChanged(recipes: Week, { frequencies }: SuggestionRequest, others: Others) {
  const typesOf = new Map(recipes.map((recipe) => [recipe, String(limitedTypes(recipe, frequencies))]));
  return (week: Week) => week.flatMap((before, place) => others(week).filter((recipe) => typesOf.get(recipe) === typesOf.get(before)).map((recipe) => week.with(place, recipe)));
}

/**
 * The week with the lowest sum for the whole shopping list. undefined when no week follows the choices.
 * shortcut: starts from each of the best recipes and changes one at a time, since there are too many weeks to try them all. Try pairs too if somebody finds a cheaper week by hand, and do it in a worker if the phone stops for long with many hundred recipes.
 */
export function cheapestWeek(recipes: Week, request: SuggestionRequest): Week | undefined {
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
  return bestOf(possibleNext(recipes, [], request).slice(0, mostStarts).map((first) => improved(filled([first]))));
}
