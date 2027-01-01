import type { SuggestionRequest } from "./candidates.ts";
import { pricing } from "./week-price.ts";
import { choosing, improving, type Week } from "./week-search.ts";

/** How many kronor more than the cheapest week one may cost, so that what the household has at home is used up. For all the wares together. */
export const mostExtraToUseUp = 50;

/** What is left over adds less than this to the price of a week, see pricing. */
const slack = 0.1;
/** More than all that pricing counts before the price. */
const over = 1e13;

type Wares = readonly string[];

/** Every choice of some of the wares. At most 32, since there are at most five wares. */
const someOf = (wares: Wares): readonly Wares[] => wares.reduce<readonly Wares[]>((sets, ware) => [...sets, ...sets.map((set) => [...set, ware])], [[]]);

interface Limited {
  /** The lowest week when all the wares are to be used up. */
  readonly withAll: Week;
  /** The lowest week when none of them are. */
  readonly withNone: Week;
  /** A week to start from, with dishes for these wares. */
  readonly variedFor: (wares: Wares) => Week;
}

/** The given week with all the wares, if it is not too much dearer than the one with none. Else one with as many of them as there is room for. */
export function withinMostExtra(recipes: Week, request: SuggestionRequest, { withAll, withNone, variedFor }: Limited): Week {
  const priced = pricing(recipes, request);
  const most = priced(withNone).kronor + mostExtraToUseUp + slack;
  if (priced(withAll).kronor <= most) return withAll;
  const scoreOf = (week: Week) => {
    const { penalty, kronor } = priced(week);
    return penalty + kronor + Math.ceil(Math.max(0, kronor - most)) * over;
  };
  // Any number of dishes from the latest weeks, since pricing has as few of them as it can.
  const starts = [withAll, withNone, ...someOf(request.useUp ?? []).map(variedFor)];
  return choosing(scoreOf)(starts.map((week) => improving({ recipes, toFill: request, scoreOf })(week))) ?? withNone;
}
