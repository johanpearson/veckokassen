import { canBeSuggested } from "./can-be-suggested.ts";
import { exclusionOf, type Exclusions } from "./exclusion.ts";
import type { TagRow } from "./food-types.ts";
import { type Frequencies, limitedTypes } from "./frequency.ts";
import { possibleNext } from "./possible-next.ts";
import { rankIn } from "./rank-in.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { hasFoodType } from "./tag-choice.ts";

export interface PlannableRecipe {
  readonly id: string;
  readonly tags: readonly RecipeTag[];
  readonly ingredients: readonly TagRow[];
  /** Has a heart. */
  readonly isSaved: boolean;
  readonly wasLastWeek: boolean;
}

export interface SuggestionRequest {
  readonly recipes: readonly PlannableRecipe[];
  readonly dinners: number;
  readonly frequencies: Frequencies;
  readonly exclusions: Exclusions;
  /** The same number gives the same suggestions. */
  readonly seed: number;
}

/** The ids of the recipes. */
export interface Suggestions {
  /** One for each dinner. Together they have exactly the chosen number of each kind of food. */
  readonly week: readonly string[];
  /** To change to. */
  readonly others: readonly string[];
}

/** The week and the others together. */
const wanted = 12;

/** Without a kind of food nobody knows what to count the recipe as. */
const follows = ({ frequencies, exclusions }: SuggestionRequest) => (recipe: PlannableRecipe) =>
  canBeSuggested(recipe.ingredients) && hasFoodType(recipe.tags) && limitedTypes(recipe, frequencies).every((type) => frequencies[type] !== 0) && !exclusionOf(recipe.ingredients, exclusions);

/** Every other place is for a recipe with a heart. Each imported recipe gets one, so with more places the same recipes would come every week. */
const nextOf = (candidates: readonly PlannableRecipe[], place: number): PlannableRecipe | undefined =>
  (place % 2 === 1 ? candidates.find(({ isSaved, wasLastWeek }) => isSaved && !wasLastWeek) : undefined) ?? candidates[0];

/** Adds recipes one at a time, until there are enough or none that can come next. */
function filled(chosen: readonly PlannableRecipe[], count: number, candidatesAfter: (chosen: readonly PlannableRecipe[]) => readonly PlannableRecipe[]): readonly PlannableRecipe[] {
  const next = chosen.length < count ? nextOf(candidatesAfter(chosen), chosen.length) : undefined;
  return next ? filled([...chosen, next], count, candidatesAfter) : chosen;
}

const without = (recipes: readonly PlannableRecipe[], chosen: readonly PlannableRecipe[]) => recipes.filter((recipe) => !chosen.includes(recipe));

/** A week that follows every choice, and others to change to. "tooFew" when there is no such week. */
export function suggest(request: SuggestionRequest): Suggestions | "tooFew" {
  const { dinners, seed } = request;
  const rank = rankIn(seed);
  const mixed = request.recipes.filter(follows(request)).sort((a, b) => rank(a.id) - rank(b.id));
  const fresh = mixed.filter(({ wasLastWeek }) => !wasLastWeek);
  const all = [...fresh, ...mixed.filter(({ wasLastWeek }) => wasLastWeek)];
  const weekFrom = (recipes: readonly PlannableRecipe[]) => filled([], dinners, (chosen) => possibleNext(without(recipes, chosen), chosen, request));
  // Last week's recipes are only for a week that is not possible without them.
  const week = [fresh, all].map(weekFrom).find(({ length }) => length === dinners);
  if (!week) return "tooFew";
  // Only those that fit in some week that follows the choices.
  const possible = possibleNext(all, [], request);
  const ids = filled(week, wanted, (chosen) => without(possible, chosen)).map(({ id }) => id);
  return { week: ids.slice(0, dinners), others: ids.slice(dinners) };
}
