import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { kindsOf, possibleNext } from "./possible-next.ts";
import { usingUp } from "./use-up.ts";

type Recipes = readonly PlannableRecipe[];

/** Best first after the given week, for its next place. */
type Sort = (candidates: Recipes, week: Recipes, place: number) => Recipes;

/**
 * Adds dishes to the chosen ones, so that as many as possible of the wares that are to be used up get one, and with as few dishes as possible. Also one from the reserve or from last week.
 * Nothing in a week that has dishes already, since that one is not filled.
 * shortcut: tries each kind of first dish and then takes the best one at a time. Try pairs too if somebody finds a week by hand that uses more.
 */
export function dishesFor(possible: Recipes, request: SuggestionRequest, sorted: Sort) {
  const { unusedIn, countIn } = usingUp(request.inWeek?.length ? [] : request.useUp);
  const nextAfter = (chosen: Recipes): Recipes => {
    const unused = unusedIn(chosen);
    if (unused.length === 0) return [];
    const using = possibleNext(possible.filter((recipe) => !chosen.includes(recipe)), chosen, request).filter((recipe) => countIn(recipe, unused) > 0);
    return sorted(using, chosen, chosen.length);
  };
  const filled = (chosen: Recipes): Recipes => {
    const [next] = nextAfter(chosen);
    return next ? filled([...chosen, next]) : chosen;
  };
  return (chosen: Recipes): Recipes => {
    // Those that use the same and count for the same are as good, so only the best of them is tried.
    const firsts = new Map<string, PlannableRecipe>();
    for (const recipe of nextAfter(chosen)) {
      const key = JSON.stringify([unusedIn([recipe]), kindsOf(recipe, request)]);
      if (!firsts.has(key)) firsts.set(key, recipe);
    }
    const weeks = [...firsts.values()].map((first) => filled([...chosen, first]));
    const [best = chosen] = weeks.toSorted((a, b) => unusedIn(a).length - unusedIn(b).length || a.length - b.length);
    return best;
  };
}
