import { withinMostExtra } from "./affordable-use-up.ts";
import type { SuggestionRequest } from "./candidates.ts";
import { resortsIn } from "./last-resort.ts";
import { scoringNear } from "./near-cheapest.ts";
import { possibleNext, type WeekToFill } from "./possible-next.ts";
import { usedIn } from "./use-up.ts";
import { wishesMetIn } from "./style-wish.ts";
import { pricing } from "./week-price.ts";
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

/** The week with the lowest sum, or one that costs nearly the same and meets more of the chosen styles, or as many of them and has more hearts. What is to be used up may make the lowest sum a little higher. "variedFor" has a week to start from, with dishes for the given wares. */
export function cheapestWeek(recipes: Week, asked: SuggestionRequest, variedFor: (wares: readonly string[]) => Week): Week {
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

function withWishes(recipes: Week, { request, lowest, ends }: Low): Week {
  const priced = pricing(recipes, request);
  const nearScore = scoringNear(priced(lowest), { priced, wishesMet: wishesMetIn(recipes, request.styles), ...request });
  const chosen = choosing(nearScore)([lowest, ...ends].map(improving({ recipes, toFill: request, scoreOf: nearScore }))) ?? lowest;
  return nearScore(chosen) === Infinity ? lowest : chosen;
}
