import { bestFirst, candidatesFor, type SuggestionRequest } from "./candidates.ts";
import { isSlow } from "./is-slow.ts";
import { possibleNext } from "./possible-next.ts";
import { mostSuggested, type Suggestions } from "./suggest.ts";
import { pricing } from "./week-price.ts";

/** With exactly as many dishes of slow food as the request says, or any number without that. */
type WeekFor = (request: SuggestionRequest) => Suggestions | "tooFew";

/** One more to choose from, last, if the others have none. Also from the starter pack. */
function withSlowAmong({ week, others }: Suggestions, request: SuggestionRequest): Suggestions {
  const candidates = possibleNext(candidatesFor(request), [], { ...request, slowDishes: undefined });
  const more = candidates.filter((recipe) => isSlow(recipe) && !week.includes(recipe.id));
  const [best] = more.toSorted(bestFirst({ ...request, recipes: more }));
  if (!best || more.some(({ id }) => others.includes(id))) return { week, others };
  return { week, others: [...others.slice(0, mostSuggested - week.length - 1), best.id] };
}

/** What goes before the wishes: different main wares, what is to be used up and what the household had lately. The lower the better. */
function penaltyIn(request: SuggestionRequest) {
  const priced = pricing(request.recipes, request);
  return ({ week }: Suggestions) => priced(request.recipes.filter(({ id }) => week.includes(id))).penalty;
}

/** A wish never brings back a recipe that the household had lately. */
const withoutLate = (request: SuggestionRequest): SuggestionRequest => ({ ...request, recipes: request.recipes.filter((recipe) => !(isSlow(recipe) && recipe.weeksAgo)) });
/** Slow food from the starter pack is not a reserve when no other fits. */
const withStarters = (request: SuggestionRequest): SuggestionRequest => ({ ...request, recipes: request.recipes.map((recipe) => (isSlow(recipe) ? { ...recipe, isReserve: false } : recipe)) });

/** Whether a week is as good as the one with any number of dishes of slow food, for all that goes before this wish. */
function comparing(request: SuggestionRequest, free: () => Suggestions | "tooFew") {
  const penaltyOf = penaltyIn(request);
  return (found: Suggestions): boolean => {
    if (request.weekendDish !== undefined && !found.week.includes(request.weekendDish)) return false;
    const penalty = penaltyOf(found);
    // Nothing is better than none, and the other week takes as long to find.
    if (penalty === 0) return true;
    const other = free();
    return other === "tooFew" || penalty <= penaltyOf(other);
  };
}

/** One dish of slow food and quick food on the other days, or as near to that as it can be without breaking something that goes before the wishes. */
export function withSlowFood(request: SuggestionRequest, weekFor: WeekFor): Suggestions | "tooFew" {
  const free = () => weekFor({ ...request, slowDishes: undefined });
  const isAsGood = comparing(request, free);
  const first = (tries: readonly SuggestionRequest[]): Suggestions | "tooFew" => {
    const [next, ...others] = tries;
    if (!next) return free();
    const found = weekFor(next);
    return found !== "tooFew" && isAsGood(found) ? found : first(others);
  };
  const none = { ...request, slowDishes: 0 as const };
  if (request.slowDishes === 0) return first([none]);
  const one = withoutLate(request);
  const found = first([one, withStarters(one), none]);
  return found === "tooFew" ? found : withSlowAmong(found, request);
}
