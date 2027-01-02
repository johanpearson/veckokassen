import { canBeSuggested } from "./can-be-suggested.ts";
import { exclusionOf, type Exclusions, type RecipeContents } from "./exclusion.ts";
import { type Frequencies, limitedTypes } from "./frequency.ts";
import { type MaybeLastResort, rememberedWeeks } from "./last-resort.ts";
import type { LunchboxDish } from "./lunchboxes.ts";
import { rankIn } from "./rank-in.ts";
import { byPrice, type PriceLevel } from "./by-price.ts";
import type { RecipeToBuy } from "./recipe-cost.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import type { Stock } from "./stock.ts";
import type { StoreWithPrices } from "./store-purchase.ts";
import { type StyleWishes, wishedStyles, wishesMet } from "./style-wish.ts";
import { hasFoodType } from "./tag-choice.ts";

export interface PlannableRecipe extends RecipeToBuy, MaybeLastResort, Pick<RecipeContents, "statedAllergies"> {
  readonly id: string;
  readonly tags: readonly RecipeTag[];
  readonly minutes: number;
  /** Has a heart. */
  readonly isSaved: boolean;
  /** Fetched from the web lately, so nobody has had time to choose it. */
  readonly isNew: boolean;
}

export interface SuggestionRequest {
  readonly recipes: readonly PlannableRecipe[];
  readonly dinners: number;
  readonly frequencies: Frequencies;
  readonly styles: StyleWishes;
  /** Exactly this many dishes of slow food, if it can be done without breaking what goes before the styles. Then slow food is not one of the styles. See slow-week.ts. */
  readonly slowDishes?: 0 | 1 | undefined;
  readonly exclusions: Exclusions;
  /** The same number gives the same suggestions. */
  readonly seed: number;
  readonly priceLevel: PriceLevel;
  /** In kronor for the whole week, with "budget". Without it the week has the cheapest recipes by the portion, which is fast and near enough to choose a store with. */
  readonly budget?: number | undefined;
  /** The id of a dish that is in the week whatever it costs, see weekend-dish.ts. The lowest sum and the budget are for the others. */
  readonly weekendDish?: string | undefined;
  /** Where the household shops that week. Without a store it can be only what the household has paid, and without that the prices are our own estimates. */
  readonly store?: StoreWithPrices | undefined;
  /** For one dinner, without lunch boxes. */
  readonly portions: number;
  readonly lunchboxes: number;
  /** Those that are in the week already, in its order. The suggestions use up what they open. */
  readonly inWeek?: readonly LunchboxDish[];
  /** Names of wares that the household has at home and wants to use up. Each gets a dish if it can. */
  readonly useUp?: readonly string[] | undefined;
  /** The same wares with how much there is, also those that a dish in the week uses already. It does not have to be bought. */
  readonly stock?: Stock | undefined;
  /** The ids in the weeks that the person has seen and wants another than. Only for "cheapest", since the seed gives another week otherwise. */
  readonly seenWeeks?: readonly (readonly string[])[];
}

/** Without a kind of food nobody knows what to count the recipe as. */
const follows = ({ frequencies, exclusions }: SuggestionRequest) => (recipe: PlannableRecipe) =>
  canBeSuggested(recipe.ingredients) && hasFoodType(recipe.tags) && limitedTypes(recipe, frequencies).every((type) => frequencies[type] !== 0) && !exclusionOf(recipe, exclusions);

export type Compare = (a: PlannableRecipe, b: PlannableRecipe) => number;

/** How badly a recipe suits the week that it is for. 0 is not at all. */
export type Misfit = (recipe: PlannableRecipe) => number;

/** More than any recipe is. */
const mostMisfit = 1e6;

/** Those that meet the most of the chosen styles, then the others, then the reserve, then those that do not suit the week, and after them all those that the household had lately, last week's at the end. With "cheapest" a style is only worth a little, see byPrice. */
export const byKind = ({ recipes, styles, priceLevel }: SuggestionRequest, misfit: Misfit = () => 0): Compare => {
  const unmet = (recipe: PlannableRecipe) => wishedStyles.length - (priceLevel === "cheapest" ? 0 : wishesMet(recipe, styles).length);
  const countedPlace = (recipe: PlannableRecipe) => (((recipe.weeksAgo ? rememberedWeeks.length + 1 - recipe.weeksAgo : 0) * mostMisfit + misfit(recipe)) * 2 + Number(recipe.isReserve)) * (wishedStyles.length + 1) + unmet(recipe);
  // Counted once for each recipe, since sorting asks many times.
  const places = new Map(recipes.map((recipe) => [recipe, countedPlace(recipe)]));
  const place = (recipe: PlannableRecipe) => places.get(recipe) ?? countedPlace(recipe);
  return (a, b) => place(a) - place(b);
};

/** To sort all the recipes of the request with. The seed decides between those that are as good. */
export function bestFirst(request: SuggestionRequest): Compare {
  const rank = rankIn(request.seed);
  const kind = byKind(request);
  const price = byPrice(request, kind)(request.recipes);
  return (a, b) => kind(a, b) || price(a, b) || rank(a.id) - rank(b.id);
}

/** The recipes that follow the choices, best first. */
export function candidatesFor(request: SuggestionRequest): readonly PlannableRecipe[] {
  const recipes = request.recipes.filter(follows(request));
  return recipes.toSorted(bestFirst({ ...request, recipes }));
}
