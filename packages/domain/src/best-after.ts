import { byPrice } from "./by-price.ts";
import { byKind, type KronorOver, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { type LunchboxDish, lunchboxesIn } from "./lunchboxes.ts";
import { usesMoreOf } from "./use-up.ts";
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
  return (week: Recipes) => {
    const dishes = inOrder(week);
    const shareWith = (dish: LunchboxDish, place: number) => {
      const { inDish } = lunchboxesIn(lunchboxes, dishes.toSpliced(place, 0, dish));
      return { reuse: reuseAfter(week.map((each) => needsOf(each, inDish.get(each.id) ?? 0))), extra: inDish.get(dish.id) ?? 0 };
    };
    // The recipe takes its share of the lunch boxes from the others. The share is the same for all with the same place and tag, and there can be a thousand recipes.
    const shares = new Map<string, ReturnType<typeof shareWith>>();
    return (recipe: PlannableRecipe) => {
      const { id } = recipe;
      const isSuitable = recipe.tags.includes("matlåda");
      const after = dishes.findIndex((dish) => dish.id > id && !inWeek.includes(dish));
      const place = after < 0 ? dishes.length : after;
      const key = `${place} ${isSuitable}`;
      const share = shares.get(key) ?? shareWith({ id, isSuitable }, place);
      shares.set(key, share);
      return share.reuse(needsOf(recipe, share.extra));
    };
  };
}

/** What is to be used up does not go before the budget. */
function usesMoreWithin(request: SuggestionRequest, kronorOver: KronorOver = () => 0) {
  const usesMore = usesMoreOf(request);
  return (week: Recipes) => {
    const countOf = usesMore(week);
    return (recipe: PlannableRecipe) => (kronorOver(recipe) > 0 ? 0 : countOf(recipe));
  };
}

/** Compares the given recipes, which are sorted by bestFirst already. First the one that uses the most of what is to be used up and that the week does not use, or leaves enough of, as long as it fits in the budget. Between those that are as good, the one that uses the most of what the week opens. */
export function bestAfter(request: SuggestionRequest, kronorOver?: KronorOver) {
  const kind = byKind(request, kronorOver);
  const [price, reuse] = [byPrice(request, kind), reuseIn(request)];
  const usesMore = usesMoreWithin(request, kronorOver);
  return (week: Recipes, among: Recipes, isPreferred: (recipe: PlannableRecipe) => boolean = () => false) => {
    const [usesMoreIn, priceAmong] = [usesMore(week), price(among)];
    const kronor = new Map(request.recipes.map((recipe) => [recipe, 0]));
    const reuseOf = reuse(week);
    for (const recipe of kronor.keys()) kronor.set(recipe, week.includes(recipe) ? 0 : reuseOf(recipe));
    const reused = (recipe: PlannableRecipe) => kronor.get(recipe) ?? 0;
    return (a: PlannableRecipe, b: PlannableRecipe) => usesMoreIn(b) - usesMoreIn(a) || kind(a, b) || Number(isPreferred(b)) - Number(isPreferred(a)) || priceAmong(a, b) || reused(b) - reused(a);
  };
}
