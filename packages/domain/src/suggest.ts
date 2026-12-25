import { bestAfter } from "./best-after.ts";
import { bestFirst, candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { cheapestWeek } from "./cheapest-week.ts";
import { inBestWeek } from "./in-best-week.ts";
import { possibleNext } from "./possible-next.ts";

type Recipes = readonly PlannableRecipe[];

/** The ids of the recipes. */
export interface Suggestions {
  /** One for each dinner. Together they have exactly the chosen number of each kind of food. */
  readonly week: readonly string[];
  /** To change to. */
  readonly others: readonly string[];
}

/** The week and the others together. */
export const mostSuggested = 12;
/** Fewer than this is less to choose from than the app promises, so the reserve fills up to it. */
export const fewestPromised = 10;

/** Every other place is for a recipe with a heart. Each imported recipe gets one, so with more places the same recipes would come every week.
 * Every fourth is for a new recipe from the web, or they would rarely be seen among all the others. */
function hasPlace({ isSaved, isNew }: PlannableRecipe, place: number): boolean {
  return place % 2 === 1 ? isSaved : place % 4 === 2 && isNew;
}

const without = (recipes: Recipes, chosen: Recipes) => recipes.filter((recipe) => !chosen.includes(recipe));

/** The recipes that can come after the chosen ones among the suggestions. */
function othersAfter(possible: Recipes, chosen: Recipes): Recipes {
  const left = without(possible, chosen);
  return left[0]?.isReserve && chosen.length >= fewestPromised ? [] : left;
}

/** The recipes that decide which packages are open: what the household has chosen, or for an empty week the suggested ones. */
function openingIn({ recipes, inWeek = [] }: SuggestionRequest) {
  const already = recipes.filter(({ id }) => inWeek.includes(id));
  return (suggested: Recipes) => (already.length > 0 ? already : suggested);
}

/** A week that follows every choice, and others to change to. "tooFew" when there is no such week. */
export function suggest(request: SuggestionRequest): Suggestions | "tooFew" {
  const { dinners, isCheapest } = request;
  // Only those that fit in some week that follows the choices.
  const possible = possibleNext(candidatesFor(request), [], request);
  if (possible.length === 0) return "tooFew";
  const opening = openingIn(request);
  const bestAfterWeek = bestAfter(request);
  /** Best first. A heart does not make a recipe cheaper. */
  const sorted = (candidates: Recipes, week: Recipes, place: number) => candidates.toSorted(bestAfterWeek(opening(week), isCheapest ? undefined : (recipe) => hasPlace(recipe, place)));

  const canFollow = inBestWeek(possible, request);
  const fill = (chosen: Recipes): Recipes => {
    const next = chosen.length < dinners ? sorted(without(possible, chosen), chosen, chosen.length).find(canFollow(chosen)) : undefined;
    return next ? fill([...chosen, next]) : chosen;
  };
  const varied = fill([]);
  const exactly = { isReserve: varied.filter(({ isReserve }) => isReserve).length, wasLastWeek: varied.filter(({ wasLastWeek }) => wasLastWeek).length };
  const week = isCheapest ? cheapestWeek(possible, { ...request, exactly }, varied).toSorted(bestFirst(request)) : varied;

  const addOthers = (chosen: Recipes): Recipes => {
    const [next] = chosen.length < mostSuggested ? sorted(othersAfter(possible, chosen), week, chosen.length) : [];
    return next ? addOthers([...chosen, next]) : chosen;
  };
  const ids = addOthers(week).map(({ id }) => id);
  return { week: ids.slice(0, dinners), others: ids.slice(dinners) };
}
