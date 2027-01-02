import { bestAfter } from "./best-after.ts";
import { bestFirst, candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { budgetWeek } from "./budget-week.ts";
import { cheapestWeek } from "./cheapest-week.ts";
import { inBestWeek } from "./in-best-week.ts";
import { resortsIn } from "./last-resort.ts";
import { dishesFor } from "./dishes-for.ts";
import { withSlowFood } from "./slow-week.ts";
import { usingUp } from "./use-up.ts";
import { possibleNext } from "./possible-next.ts";

type Recipes = readonly PlannableRecipe[];

/** The ids of the recipes. */
export interface Suggestions {
  /** One for each dinner. Together they have the chosen number of each kind of food. */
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

const chosenIn = ({ recipes, inWeek = [] }: SuggestionRequest): Recipes => recipes.filter(({ id }) => inWeek.some((dish) => dish.id === id));

/** What a dish in the week uses already needs no other dish. */
const withoutUsed = (request: SuggestionRequest): SuggestionRequest => ({ ...request, useUp: usingUp(request.useUp).unusedIn(chosenIn(request)) });

/** The recipes that decide which packages are open: what the household has chosen, or for an empty week the suggested ones. */
function openingIn(request: SuggestionRequest) {
  const already = chosenIn(request);
  return (suggested: Recipes) => (already.length > 0 ? already : suggested);
}

/** Best first. When the price matters, a heart only decides between those that cost about as much. */
function sorting(request: SuggestionRequest) {
  const opening = openingIn(request);
  const bestAfterWeek = bestAfter(request);
  return (candidates: Recipes, week: Recipes, place: number) => candidates.toSorted(bestAfterWeek(opening(week), candidates, request.priceLevel === "any" ? (recipe) => hasPlace(recipe, place) : undefined));
}

/** A budget changes the week that the household would get if the price did not matter, so it starts with that one. */
const mixFor = (request: SuggestionRequest): SuggestionRequest => (request.budget !== undefined && request.priceLevel === "budget" ? { ...request, priceLevel: "any" } : request);

/** The cheapest first. With "cheapest" it is also the week with the lowest sum, that is as good otherwise, and with a budget one that fits it. */
function pricedWeek(variedFor: (wares: readonly string[]) => Recipes, possible: Recipes, request: SuggestionRequest): Recipes | undefined {
  const varied = variedFor(request.useUp ?? []);
  const { priceLevel, budget } = request;
  const withBudget = budget === undefined ? varied : budgetWeek(possible, { ...request, budget, exactly: resortsIn(varied) }, varied);
  const recipes = priceLevel === "cheapest" ? cheapestWeek(possible, request, variedFor) : withBudget;
  return recipes?.toSorted(bestFirst({ ...request, recipes }));
}

/** The week as it is when it has the kept one already, or else filled around it. */
function filledAround(kept: Recipes, fillFrom: (kept: Recipes) => Recipes): Recipes {
  const free = fillFrom([]);
  return kept.every((recipe) => free.includes(recipe)) ? free : fillFrom(kept);
}

/** undefined when the chosen number of dishes of slow food does not fit in the price. */
function chosenWeek(possible: Recipes, request: SuggestionRequest): Recipes | undefined {
  const { dinners, priceLevel } = request;
  const sortedForMix = sorting(mixFor(request));

  const fillFrom = (kept: Recipes): Recipes => {
    const canFollow = inBestWeek(possible, request, kept);
    const fill = (chosen: Recipes): Recipes => {
      // Those that cannot follow are left out first, so that a fish is only compared with other fish when the week must have one.
      const [next] = chosen.length < dinners ? sortedForMix(without(possible, chosen).filter(canFollow(chosen)), chosen, chosen.length) : [];
      return next ? fill([...chosen, next]) : chosen;
    };
    return fill(kept);
  };
  const onWeekend = possible.filter(({ id }) => id === request.weekendDish);
  const variedFor = (useUp: readonly string[]) => filledAround(dishesFor(possible, { ...request, useUp }, sortedForMix)(onWeekend), fillFrom);
  return priceLevel === "any" ? variedFor(request.useUp ?? []) : pricedWeek(variedFor, possible, request);
}

/** With exactly as many dishes of slow food as the request says. */
function weekFor(request: SuggestionRequest): Suggestions | "tooFew" {
  const { dinners } = request;
  // Only those that fit in some week that follows the choices.
  const possible = possibleNext(candidatesFor(mixFor(request)), [], request);
  const week = possible.length > 0 ? chosenWeek(possible, request) : undefined;
  if (!week) return "tooFew";

  const sorted = sorting(request);
  const addOthers = (chosen: Recipes): Recipes => {
    const [next] = chosen.length < mostSuggested ? sorted(othersAfter(possible, chosen), week, chosen.length) : [];
    return next ? addOthers([...chosen, next]) : chosen;
  };
  const ids = addOthers(week).map(({ id }) => id);
  return { week: ids.slice(0, dinners), others: ids.slice(dinners) };
}

/** A week that follows every choice, and others to change to. "tooFew" when there is no such week. */
export function suggest(asked: SuggestionRequest): Suggestions | "tooFew" {
  const request = withoutUsed(asked);
  return request.slowDishes === undefined ? weekFor(request) : withSlowFood(request, weekFor);
}
