import { canBeSuggested } from "./can-be-suggested.ts";
import { exclusionOf, type Exclusions, type RecipeContents } from "./exclusion.ts";
import { type Frequencies, limitedTypes } from "./frequency.ts";
import { rankIn } from "./rank-in.ts";
import { type RecipeToBuy, recipeCost } from "./recipe-cost.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { hasWishedStyle, type StyleWishes } from "./style-wish.ts";
import { hasFoodType } from "./tag-choice.ts";

export interface PlannableRecipe extends RecipeToBuy, Pick<RecipeContents, "statedAllergies"> {
  readonly id: string;
  readonly tags: readonly RecipeTag[];
  readonly minutes: number;
  /** Has a heart. */
  readonly isSaved: boolean;
  /** Fetched from the web lately, so nobody has had time to choose it. */
  readonly isNew: boolean;
  /** Only for when the others are too few: from the starter pack, and nobody in the household has given it a heart. */
  readonly isReserve: boolean;
  readonly wasLastWeek: boolean;
}

export interface SuggestionRequest {
  readonly recipes: readonly PlannableRecipe[];
  readonly dinners: number;
  readonly frequencies: Frequencies;
  readonly styles: StyleWishes;
  readonly exclusions: Exclusions;
  /** The same number gives the same suggestions. */
  readonly seed: number;
  /** As cheap as possible. */
  readonly isCheapest: boolean;
  /** For one dinner, without lunch boxes. */
  readonly portions: number;
  readonly lunchboxes: number;
}

/** Without a kind of food nobody knows what to count the recipe as. */
const follows = ({ frequencies, exclusions }: SuggestionRequest) => (recipe: PlannableRecipe) =>
  canBeSuggested(recipe.ingredients) && hasFoodType(recipe.tags) && limitedTypes(recipe, frequencies).every((type) => frequencies[type] !== 0) && !exclusionOf(recipe, exclusions);

/** For one portion. A recipe where a price is missing would look too cheap, so it comes after the others. */
function portionPrice(recipe: PlannableRecipe): number {
  const { used, withoutPrice } = recipeCost(recipe, recipe.servings);
  return withoutPrice > 0 ? Number.MAX_VALUE : used / recipe.servings;
}

/** To sort with: those with a chosen style, then the others, then the reserve, and last week's after them all. When the week should be cheap, the lowest price for each portion goes first among those. */
export function bestFirst({ recipes, seed, styles, isCheapest }: SuggestionRequest): (a: PlannableRecipe, b: PlannableRecipe) => number {
  const rank = rankIn(seed);
  const place = (recipe: PlannableRecipe) => (recipe.wasLastWeek ? 4 : 0) + (recipe.isReserve ? 2 : 0) + (hasWishedStyle(recipe, styles) ? 0 : 1);
  const prices = new Map(isCheapest ? recipes.map((recipe) => [recipe.id, portionPrice(recipe)]) : []);
  const price = ({ id }: PlannableRecipe) => prices.get(id) ?? 0;
  return (a, b) => place(a) - place(b) || price(a) - price(b) || rank(a.id) - rank(b.id);
}

/** The recipes that follow the choices, best first. */
export const candidatesFor = (request: SuggestionRequest): readonly PlannableRecipe[] => request.recipes.filter(follows(request)).sort(bestFirst(request));
