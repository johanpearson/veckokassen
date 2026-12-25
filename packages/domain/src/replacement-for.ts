import { candidatesFor, type SuggestionRequest } from "./candidates.ts";
import { possibleNext } from "./possible-next.ts";
import { withSameTypes } from "./same-types.ts";

export interface Swap {
  /** The one to change from. */
  readonly recipeId: string;
  readonly isInWeek: boolean;
  /** Already shown, or changed from before. */
  readonly taken: readonly string[];
}

/** The id of the best recipe to change to. In the week it has the same kinds of food, so that the week still has the chosen numbers. */
export function replacementFor(request: SuggestionRequest, { recipeId, isInWeek, taken }: Swap): string | undefined {
  const candidates = candidatesFor(request);
  const fitting = isInWeek ? withSameTypes(candidates, request.recipes.find(({ id }) => id === recipeId)) : possibleNext(candidates, [], request);
  return fitting.find(({ id }) => id !== recipeId && !taken.includes(id))?.id;
}
