import { withinMostExtra } from "./affordable-use-up.ts";
import { candidatesFor, type SuggestionRequest } from "./candidates.ts";
import { resortsIn } from "./last-resort.ts";
import { scoringNear } from "./near-cheapest.ts";
import { possibleNext, type WeekToFill } from "./possible-next.ts";
import { usedIn } from "./use-up.ts";
import { wishesMetIn } from "./style-wish.ts";
import { type Priced, pricing } from "./week-price.ts";
import { choosing, improving, type LowWeeks, othersIn, type Week } from "./week-search.ts";

/** So that many recipes do not make the phone slow. With 24 made up banks of about 80 recipes, more starts gave the same weeks. */
const mostStarts = 30;

/**
 * Weeks with a low sum for the whole shopping list, and the one with the lowest. Starts from the given week too, so it never repeats a main ware more than that one.
 * shortcut: starts from each of the best recipes and changes one at a time, since there are too many weeks to try them all. Try pairs too if somebody finds a cheaper week by hand, and do it in a worker if the phone stops for long with many hundred recipes.
 */
export function lowWeeks(recipes: Week, request: SuggestionRequest & WeekToFill, known: Week): LowWeeks {
  const priced = pricing(recipes, request);
  const scoreOf = (week: Week) => {
    const { penalty, kronor } = priced(week);
    return penalty + kronor;
  };
  const bestOf = choosing(scoreOf);
  const others = othersIn(recipes);
  const filled = (week: Week): Week => {
    if (week.length === request.dinners) return week;
    const longer = bestOf(possibleNext(others(week), week, request).map((recipe) => [...week, recipe]));
    return longer ? filled(longer) : week;
  };
  const kept = recipes.filter(({ id }) => id === request.weekendDish);
  const starts = possibleNext(others(kept), kept, request).slice(0, mostStarts).map((first) => filled([...kept, first]));
  const ends = [...starts, known].map(improving({ recipes, toFill: request, scoreOf }));
  return { lowest: bestOf(ends) ?? known, ends };
}

/** The week with the lowest sum, or one that costs nearly the same and meets more of the chosen styles, or as many of them and has more hearts. What is to be used up may make the lowest sum a little higher. "variedFor" has a week to start from, with dishes for the given wares. undefined when the chosen number of dishes of slow food would make it too dear. */
export function cheapestWeek(recipes: Week, asked: SuggestionRequest, variedFor: (wares: readonly string[]) => Week): Week | undefined {
  const { useUp = [] } = asked;
  const lowFor = (wares: readonly string[], known: Week) => {
    const request = { ...asked, useUp: wares, exactly: resortsIn(known) };
    return { request, ...lowWeeks(recipes, request, known) };
  };
  const all = lowFor(useUp, variedFor(useUp));
  const chosen = useUp.length > 0 ? withinMostExtra(recipes, asked, { withAll: all.lowest, withNone: lowFor([], variedFor([])).lowest, variedFor }) : all.lowest;
  // The others are only to choose a style or a heart from.
  return withWishes(recipes, chosen === all.lowest ? all : { ...lowFor(usedIn(chosen, useUp), chosen), lowest: chosen });
}

interface Low extends LowWeeks {
  readonly request: SuggestionRequest & WeekToFill;
}

/** With any number of dishes of slow food, so also with the recipes that the chosen number leaves out. */
function lowestWithAny(asked: Low["request"], known: Week): Priced {
  const request = { ...asked, slowDishes: undefined };
  const recipes = possibleNext(candidatesFor(request), [], request);
  return pricing(recipes, request)(lowWeeks(recipes, request, known).lowest);
}

function withWishes(recipes: Week, { request, lowest, ends }: Low): Week | undefined {
  const priced = pricing(recipes, request);
  // How much slow food there is in the week is a wish too, so the limit is from the cheapest week with any number.
  const cheapest = request.slowDishes === undefined ? priced(lowest) : lowestWithAny(request, lowest);
  const nearScore = scoringNear(cheapest, { priced, wishesMet: wishesMetIn(recipes, request.styles), ...request });
  const chosen = choosing(nearScore)([lowest, ...ends].map(improving({ recipes, toFill: request, scoreOf: nearScore }))) ?? lowest;
  if (nearScore(chosen) < Infinity) return chosen;
  return request.slowDishes === undefined ? lowest : undefined;
}
