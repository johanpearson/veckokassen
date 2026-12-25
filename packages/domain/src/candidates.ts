import { canBeSuggested } from "./can-be-suggested.ts";
import { exclusionOf, type Exclusions } from "./exclusion.ts";
import type { TagRow } from "./food-types.ts";
import { type Frequencies, limitedTypes } from "./frequency.ts";
import { rankIn } from "./rank-in.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { hasWishedStyle, type StyleWishes } from "./style-wish.ts";
import { hasFoodType } from "./tag-choice.ts";

export interface PlannableRecipe {
  readonly id: string;
  readonly tags: readonly RecipeTag[];
  readonly minutes: number;
  readonly ingredients: readonly TagRow[];
  /** Has a heart. */
  readonly isSaved: boolean;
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
}

/** Without a kind of food nobody knows what to count the recipe as. */
const follows = ({ frequencies, exclusions }: SuggestionRequest) => (recipe: PlannableRecipe) =>
  canBeSuggested(recipe.ingredients) && hasFoodType(recipe.tags) && limitedTypes(recipe, frequencies).every((type) => frequencies[type] !== 0) && !exclusionOf(recipe.ingredients, exclusions);

/** The recipes that follow the choices, best first: those with a chosen style, then the others, and last week's after them all. */
export function candidatesFor(request: SuggestionRequest): readonly PlannableRecipe[] {
  const rank = rankIn(request.seed);
  const place = (recipe: PlannableRecipe) => (recipe.wasLastWeek ? 2 : 0) + (hasWishedStyle(recipe, request.styles) ? 0 : 1);
  return request.recipes.filter(follows(request)).sort((a, b) => place(a) - place(b) || rank(a.id) - rank(b.id));
}
