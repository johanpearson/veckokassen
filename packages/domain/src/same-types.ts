import type { PlannableRecipe } from "./candidates.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { isFoodType } from "./tag-choice.ts";

const typesOf = (tags: readonly RecipeTag[]) => String(tags.filter(isFoodType).toSorted());

/** Those with the same kinds of food, so that a week still has the chosen numbers after a change. */
export function withSameTypes(recipes: readonly PlannableRecipe[], other: PlannableRecipe | undefined): readonly PlannableRecipe[] {
  const types = typesOf(other?.tags ?? []);
  return recipes.filter(({ tags }) => typesOf(tags) === types);
}
