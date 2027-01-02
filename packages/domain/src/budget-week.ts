import type { SuggestionRequest } from "./candidates.ts";
import { lowWeeks } from "./cheapest-week.ts";
import type { WeekToFill } from "./possible-next.ts";
import { wishedStyles, wishesMetIn } from "./style-wish.ts";
import { usingUp } from "./use-up.ts";
import { type Priced, pricing, slack } from "./week-price.ts";
import { choosing, improving, type Week } from "./week-search.ts";

/** The part of the budget that the week should cost at most, so that there is room for more on the list. */
const aim = 0.9;

/** Each is more than a week of all that comes after it: a krona over, one from the starter pack, a ware that is not used up, a chosen style that a recipe does not meet, one that is changed, and a heart or a new one that is lost. */
const [over, reserve, notUsedUp, notMet, changed, lost] = [1e6, 1e5, 1e4, 150, 15, 1];
/** So that what goes before the price also does it when a week is thousands of kronor over. */
const penalty = 100;
/** A whole week is less than one chosen style. */
const krona = 0.01;

const countOf = (week: Week, of: "isReserve" | "isSaved" | "isNew") => week.filter((recipe) => recipe[of]).length;

interface Scoring extends Pick<ReturnType<typeof usingUp>, "unusedIn"> {
  readonly priced: (week: Week) => Priced;
  readonly wishesMet: (recipe: Week[number]) => number;
  /** In kronor. */
  readonly target: number;
  /** The week that the household would get if the price did not matter. */
  readonly varied: Week;
}

const isWithin = ({ kronor }: Priced, target: number) => kronor <= target + slack;

/** The lower the better. "mostWished" makes room for more of the chosen style by also making the week cheaper. "nearVaried" takes rather the varied week than a cheaper one, as long as it is within the target. */
function scoringBudget({ priced, wishesMet, target, varied, unusedIn }: Scoring) {
  const lostOf = (week: Week, of: "isSaved" | "isNew") => Math.max(0, countOf(varied, of) - countOf(week, of));
  const before = (week: Week, price: Priced): number => {
    const kronorOver = isWithin(price, target) ? 0 : Math.ceil(price.kronor - target);
    return price.penalty * penalty + kronorOver * over + countOf(week, "isReserve") * reserve + unusedIn(week).length * notUsedUp + week.reduce((sum, recipe) => sum + wishedStyles.length - wishesMet(recipe), 0) * notMet;
  };
  return {
    mostWished: (week: Week): number => {
      const price = priced(week);
      return before(week, price) + price.kronor * krona;
    },
    nearVaried: (week: Week): number =>
      before(week, priced(week)) + week.filter((recipe) => !varied.includes(recipe)).length * changed + (lostOf(week, "isSaved") + lostOf(week, "isNew")) * lost,
  };
}

interface Attempt {
  readonly toFill: Request;
  /** In kronor. */
  readonly target: number;
  readonly from: readonly Week[];
}

type Request = SuggestionRequest & WeekToFill & { readonly budget: number };

/** Best first. The cheapest week takes much longer to find than to change the varied one, so it is only used when that was not enough. With a chosen style it always is, since changing one recipe at a time can stop before the week has as many of them as fit. */
function* attemptsFor(recipes: Week, request: Request, varied: Week, hasWished: boolean): Generator<Attempt> {
  const { budget, exactly } = request;
  if (!hasWished) yield { toFill: request, target: budget * aim, from: [varied] };
  const cheapest = lowWeeks(recipes, request, varied).lowest;
  const from = hasWished ? [varied, cheapest] : [cheapest];
  yield { toFill: request, target: budget * aim, from };
  if (!hasWished) yield { toFill: request, target: budget, from: [varied] };
  yield { toFill: request, target: budget, from };
  // Slow food is a wish, and a wish does not bring more from the starter pack.
  if (request.slowDishes !== undefined) return;
  const withReserve = { ...request, exactly: { ...exactly, reserve: undefined } };
  yield { toFill: withReserve, target: budget, from: [cheapest] };
  yield { toFill: withReserve, target: budget, from: [lowWeeks(recipes, withReserve, cheapest).lowest] };
}

interface Found {
  readonly week: Week;
  readonly isWithinBudget: boolean;
}

/** The best week that can be reached from those that an attempt starts from. */
function searching(recipes: Week, asked: Omit<Scoring, "target">) {
  const hasWished = recipes.some(asked.wishesMet);
  return ({ toFill, target, from }: Attempt): Week => {
    const { mostWished, nearVaried } = scoringBudget({ ...asked, target });
    const starts = hasWished ? [...from, ...from.map(improving({ recipes, toFill, scoreOf: mostWished }))] : from;
    return choosing(nearVaried)(starts.map(improving({ recipes, toFill, scoreOf: nearVaried }))) ?? asked.varied;
  };
}

/** With "useUp" in the request, every week that it finds within the budget uses all of it that the bank can. */
function* weeksFor(recipes: Week, request: Request, varied: Week, unusedIn: Scoring["unusedIn"]): Generator<Found> {
  const [priced, wishesMet] = [pricing(recipes, request), wishesMetIn(recipes, request.styles)];
  const weekFrom = searching(recipes, { priced, wishesMet, varied, unusedIn });
  for (const attempt of attemptsFor(recipes, request, varied, recipes.some(wishesMet))) {
    const week = weekFrom(attempt);
    yield { week, isWithinBudget: isWithin(priced(week), attempt.target) };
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
 * undefined when no week with the chosen number of dishes of slow food fits.
 * "exactly" has how many the varied week has from the starter pack and from the latest weeks.
 */
export function budgetWeek(recipes: Week, request: Request, varied: Week): Week | undefined {
  const { useUp = [] } = request;
  const { unusedIn } = usingUp(useUp);
  const withAll = useUp.length > 0 ? firstWithin(weeksFor(recipes, request, varied, unusedIn)) : undefined;
  if (withAll) return withAll;
  const week = fewestUnused(weeksFor(recipes, { ...request, useUp: [] }, varied, unusedIn), unusedIn);
  return request.slowDishes !== undefined && !isWithin(pricing(recipes, request)(week), request.budget) ? undefined : week;
}
