import { candidatesFor, type SuggestionRequest } from "./candidates.ts";
import { possibleNext } from "./possible-next.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { isFoodType } from "./tag-choice.ts";

export interface Swap {
  /** The one to change from. */
  readonly recipeId: string;
  readonly isInWeek: boolean;
  /** Already shown, or changed from before. */
  readonly taken: readonly string[];
}

const typesOf = (tags: readonly RecipeTag[]) => String(tags.filter(isFoodType).toSorted());

/** The id of the best recipe to change to. In the week it has the same kinds of food, so that the week still has the chosen numbers. */
export function replacementFor(request: SuggestionRequest, { recipeId, isInWeek, taken }: Swap): string | undefined {
  const candidates = candidatesFor(request);
  const types = typesOf(request.recipes.find(({ id }) => id === recipeId)?.tags ?? []);
  const fitting = isInWeek ? candidates.filter(({ tags }) => typesOf(tags) === types) : possibleNext(candidates, [], request);
  return fitting.find(({ id }) => id !== recipeId && !taken.includes(id))?.id;
}
