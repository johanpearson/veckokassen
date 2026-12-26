import { byPrice } from "./by-price.ts";
import { byKind, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { lunchboxesIn } from "./lunchboxes.ts";
import { type FreshNeeds, freshNeeds, reuseAfter } from "./opened-wares.ts";

type Recipes = readonly PlannableRecipe[];

/** How much each recipe uses of what a week opens, in kronor. Reads the rows only once for each number of portions. */
function reuseIn({ portions, lunchboxes }: SuggestionRequest) {
  const known = new Map<string, FreshNeeds>();
  const needsOf = (recipe: PlannableRecipe, extra: number): FreshNeeds => {
    const key = `${extra} ${recipe.id}`;
    const needs = known.get(key) ?? freshNeeds({ recipe, portions: portions + extra });
    known.set(key, needs);
    return needs;
  };
  return (week: Recipes) => {
    // As in weekKronor: the first suitable dish by id gets the lunch boxes.
    const dishes = week.map(({ id, tags }) => ({ id, isSuitable: tags.includes("matlåda") })).sort((a, b) => (a.id < b.id ? -1 : 1));
    const { inDish, withoutDish } = lunchboxesIn(lunchboxes, dishes);
    const reuse = reuseAfter(week.map((recipe) => needsOf(recipe, inDish.get(recipe.id) ?? 0)));
    return (recipe: PlannableRecipe) => reuse(needsOf(recipe, recipe.tags.includes("matlåda") ? withoutDish : 0));
  };
}

/** Compares the given recipes, which are sorted by bestFirst already. Between those that are as good, the one that uses the most of what the week opens goes first. */
export function bestAfter(request: SuggestionRequest) {
  const kind = byKind(request);
  const [price, reuse] = [byPrice(request, kind), reuseIn(request)];
  return (week: Recipes, among: Recipes, isPreferred: (recipe: PlannableRecipe) => boolean = () => false) => {
    const priceAmong = price(among);
    const kronor = new Map(request.recipes.map((recipe) => [recipe, 0]));
    const reuseOf = reuse(week);
    for (const recipe of kronor.keys()) kronor.set(recipe, week.includes(recipe) ? 0 : reuseOf(recipe));
    const reused = (recipe: PlannableRecipe) => kronor.get(recipe) ?? 0;
    return (a: PlannableRecipe, b: PlannableRecipe) => kind(a, b) || Number(isPreferred(b)) - Number(isPreferred(a)) || priceAmong(a, b) || reused(b) - reused(a);
  };
}
