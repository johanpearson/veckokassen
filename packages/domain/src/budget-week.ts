import type { SuggestionRequest } from "./candidates.ts";
import { lowWeeks } from "./cheapest-week.ts";
import type { WeekToFill } from "./possible-next.ts";
import { usingUp } from "./use-up.ts";
import { type Priced, pricing } from "./week-price.ts";
import { improving, type Week } from "./week-search.ts";

/** The part of the budget that the week should cost at most, so that there is room for more on the list. */
const aim = 0.9;
/** What is left over adds less than this to the price of a week, see pricing. */
const slack = 0.1;

/** Each is more than a week of all that comes after it: a krona over, one from the starter pack, a ware that is not used up, one that is changed, and a heart or a new one that is lost. */
const [over, reserve, notUsedUp, changed, lost] = [2e4, 2e3, 300, 30, 2];

const countOf = (week: Week, of: "isReserve" | "isSaved" | "isNew") => week.filter((recipe) => recipe[of]).length;

interface Scoring extends Pick<ReturnType<typeof usingUp>, "unusedIn"> {
  readonly priced: (week: Week) => Priced;
  /** In kronor. */
  readonly target: number;
  /** The week that the household would get if the price did not matter. */
  readonly varied: Week;
}

const isWithin = ({ kronor }: Priced, target: number) => kronor <= target + slack;

/** The lower the better: rather the varied week than a cheaper one, as long as it is within the target. */
function scoringBudget({ priced, target, varied, unusedIn }: Scoring) {
  const lostOf = (week: Week, of: "isSaved" | "isNew") => Math.max(0, countOf(varied, of) - countOf(week, of));
  return (week: Week): number => {
    const price = priced(week);
    const kronorOver = isWithin(price, target) ? 0 : Math.ceil(price.kronor - target);
    const isChanged = week.filter((recipe) => !varied.includes(recipe)).length;
    return price.penalty + kronorOver * over + countOf(week, "isReserve") * reserve + unusedIn(week).length * notUsedUp + isChanged * changed + (lostOf(week, "isSaved") + lostOf(week, "isNew")) * lost;
  };
}

interface Attempt {
  readonly toFill: Request;
  /** In kronor. */
  readonly target: number;
  readonly from: Week;
}

type Request = SuggestionRequest & WeekToFill & { readonly budget: number };

/** Best first. The cheapest week takes much longer to find than to change the varied one, so it is only used when that was not enough. */
function* attemptsFor(recipes: Week, request: Request, varied: Week): Generator<Attempt> {
  const { budget, exactly } = request;
  yield { toFill: request, target: budget * aim, from: varied };
  const cheapest = lowWeeks(recipes, request, varied).lowest;
  yield { toFill: request, target: budget * aim, from: cheapest };
  yield { toFill: request, target: budget, from: varied };
  yield { toFill: request, target: budget, from: cheapest };
  const withReserve = { ...request, exactly: { ...exactly, reserve: undefined } };
  yield { toFill: withReserve, target: budget, from: cheapest };
  yield { toFill: withReserve, target: budget, from: lowWeeks(recipes, withReserve, cheapest).lowest };
}

interface Found {
  readonly week: Week;
  readonly isWithinBudget: boolean;
}

/** With "useUp" in the request, every week that it finds within the budget uses all of it that the bank can. */
function* weeksFor(recipes: Week, request: Request, varied: Week, unusedIn: Scoring["unusedIn"]): Generator<Found> {
  const priced = pricing(recipes, request);
  for (const { toFill, target, from } of attemptsFor(recipes, request, varied)) {
    const week = improving({ recipes, toFill, scoreOf: scoringBudget({ priced, target, varied, unusedIn }) })(from);
    yield { week, isWithinBudget: isWithin(priced(week), target) };
  }
}

function firstWithin(weeks: Iterable<Found>): Week | undefined {
  for (const { week, isWithinBudget } of weeks) if (isWithinBudget) return week;
  return undefined;
}

/** The one within the budget that leaves out the least of what is to be used up. The last one when none is within it. */
function fewestUnused(weeks: Iterable<Found>, unusedIn: Scoring["unusedIn"]): Week {
  const found: Found[] = [];
  for (const each of weeks) {
    found.push(each);
    // No other can be better.
    if (each.isWithinBudget && unusedIn(each.week).length === 0) break;
  }
  const within = found.filter(({ isWithinBudget }) => isWithinBudget).map(({ week }) => week);
  return within.toSorted((a, b) => unusedIn(a).length - unusedIn(b).length)[0] ?? found.at(-1)?.week ?? [];
}

/**
 * The varied week, with only as many recipes changed as it takes to fit the budget. The starter pack is only used when nothing else fits, and as little as possible.
 * What is to be used up may cost all of the budget, and as little as possible of it is left out when not all fits. When no week fits it is the cheapest one.
 * "exactly" has how many the varied week has from the starter pack and from the latest weeks.
 */
export function budgetWeek(recipes: Week, request: Request, varied: Week): Week {
  const { useUp = [] } = request;
  const { unusedIn } = usingUp(useUp);
  const withAll = useUp.length > 0 ? firstWithin(weeksFor(recipes, request, varied, unusedIn)) : undefined;
  return withAll ?? fewestUnused(weeksFor(recipes, { ...request, useUp: [] }, varied, unusedIn), unusedIn);
}
