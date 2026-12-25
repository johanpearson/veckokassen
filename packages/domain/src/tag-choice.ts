import { type FoodType, foodTypes } from "./food-types.ts";
import { type RecipeTag, recipeTags } from "./recipe-tags.ts";

export const isFoodType = (tag: RecipeTag): tag is FoodType => foodTypes.some((type) => type === tag);
/** Without one, nobody knows yet what kind of food it is. */
export const hasFoodType = (tags: readonly RecipeTag[]) => tags.some(isFoodType);

/** With the tag added or taken away. Vego is never together with another kind of food. */
export function toggledTag(tags: readonly RecipeTag[], tag: RecipeTag): readonly RecipeTag[] {
  if (tags.includes(tag)) return tags.filter((each) => each !== tag);
  const goesWithNew = (each: RecipeTag) => !isFoodType(tag) || !isFoodType(each) || (tag !== "vego" && each !== "vego");
  return recipeTags.filter((each) => each === tag || (tags.includes(each) && goesWithNew(each)));
}
