import type { Compare, PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { kronorWithoutPrice } from "./purchase.ts";
import { offersIn, recipeCost } from "./recipe-cost.ts";
import { wishesMetIn } from "./style-wish.ts";

/** "budget" and "cheapest" sort by price. Only "cheapest" chooses the week with the lowest sum, and with "any" the price does not matter. */
export type PriceLevel = "budget" | "cheapest" | "any";

interface PortionPrice {
  /** A whole number, so that a rounding error never decides. */
  readonly ore: number;
  readonly hasOffer: boolean;
}

/** For one portion of what the household makes, since a price for several depends on how much it needs. */
function portionPrice(recipe: PlannableRecipe, { portions, store }: SuggestionRequest): PortionPrice {
  const { used, withoutPrice } = recipeCost(recipe, portions, store);
  return { ore: Math.round(((used + withoutPrice * kronorWithoutPrice) / portions) * 100), hasOffer: offersIn(recipe, { portions, store }).length > 0 };
}

const isWithinTenth = (ore: number, lowest: number) => ore * 10 <= lowest * 11;

interface Grouping {
  readonly kind: Compare;
  readonly priceOf: (recipe: PlannableRecipe) => PortionPrice;
}

/** The lowest price in the group of each recipe. A group is all that cost at most a tenth more than its cheapest one. Two by two would not do, since the first can be near the second and the second near the third. */
function lowestIn(among: readonly PlannableRecipe[], { kind, priceOf }: Grouping): ReadonlyMap<string, number> {
  const lowest = new Map<string, number>();
  let cheapest: PlannableRecipe | undefined;
  const isInGroup = (recipe: PlannableRecipe) => cheapest && kind(cheapest, recipe) === 0 && isWithinTenth(priceOf(recipe).ore, priceOf(cheapest).ore);
  for (const recipe of among.toSorted((a, b) => kind(a, b) || priceOf(a).ore - priceOf(b).ore)) {
    if (!isInGroup(recipe)) cheapest = recipe;
    lowest.set(recipe.id, priceOf(cheapest ?? recipe).ore);
  }
  return lowest;
}

/** Trues first. */
const first = (a: boolean, b: boolean) => Number(b) - Number(a);

/** Compares by price among the given recipes. In a group the one that meets the most of the chosen styles goes first, then a heart, then a campaign, and then the price. Only recipes that are equal by kind share a group. */
export function byPrice(request: SuggestionRequest, kind: Compare): (among: readonly PlannableRecipe[]) => Compare {
  if (request.priceLevel === "any") return () => () => 0;
  const prices = new Map(request.recipes.map((recipe) => [recipe.id, portionPrice(recipe, request)]));
  // With a budget byKind has sorted them already.
  const met = request.priceLevel === "cheapest" ? wishesMetIn(request.recipes, request.styles) : () => 0;
  const priceOf = (recipe: PlannableRecipe) => prices.get(recipe.id) ?? portionPrice(recipe, request);
  return (among) => {
    const lowest = lowestIn(among, { kind, priceOf });
    const groupOf = (recipe: PlannableRecipe) => lowest.get(recipe.id) ?? priceOf(recipe).ore;
    return (a, b) => groupOf(a) - groupOf(b) || met(b) - met(a) || first(a.isSaved, b.isSaved) || first(priceOf(a).hasOffer, priceOf(b).hasOffer) || priceOf(a).ore - priceOf(b).ore;
  };
}
