import { byPrice } from "./by-price.ts";
import { byKind, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { type LunchboxDish, lunchboxesIn } from "./lunchboxes.ts";
import { type FreshNeeds, freshNeeds, reuseAfter } from "./opened-wares.ts";

type Recipes = readonly PlannableRecipe[];

/** How much each recipe uses of what a week opens, in kronor. Reads the rows only once for each number of portions. */
function reuseIn({ portions, lunchboxes, inWeek = [] }: SuggestionRequest) {
  const known = new Map<string, FreshNeeds>();
  const needsOf = (recipe: PlannableRecipe, extra: number): FreshNeeds => {
    const key = `${extra} ${recipe.id}`;
    const needs = known.get(key) ?? freshNeeds({ recipe, portions: portions + extra });
    known.set(key, needs);
    return needs;
  };
  /** New ones come after those that are in the week already, by id as in weekKronor. */
  const inOrder = (recipes: Recipes): readonly LunchboxDish[] => {
    const added = recipes.filter(({ id }) => !inWeek.some((dish) => dish.id === id));
    return [
      ...inWeek.filter((dish) => recipes.some(({ id }) => id === dish.id)),
      ...added.map(({ id, tags }) => ({ id, isSuitable: tags.includes("matlåda") })).sort((a, b) => (a.id < b.id ? -1 : 1)),
    ];
  };
  return (week: Recipes) => (recipe: PlannableRecipe) => {
    // The recipe takes its share of the lunch boxes from the others.
    const { inDish } = lunchboxesIn(lunchboxes, inOrder([...week, recipe]));
    const needs = (each: PlannableRecipe) => needsOf(each, inDish.get(each.id) ?? 0);
    return reuseAfter(week.map(needs))(needs(recipe));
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
