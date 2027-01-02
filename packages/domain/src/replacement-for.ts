import { bestAfter } from "./best-after.ts";
import { candidatesFor, type KronorOver, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { tooManyOfSame } from "./main-ware.ts";
import { possibleNext } from "./possible-next.ts";
import type { RecipeTag } from "./recipe-tags.ts";
import { isFoodType } from "./tag-choice.ts";
import { pricing, slack } from "./week-price.ts";

export interface Swap {
  /** The one to change from. */
  readonly recipeId: string;
  readonly isInWeek: boolean;
  /** Already shown, or changed from before. */
  readonly taken: readonly string[];
}

const typesOf = (tags: readonly RecipeTag[]) => String(tags.filter(isFoodType).toSorted());

/** Those that the week can have instead. In the week they have the same kinds of food, so that it still has the chosen numbers. */
function fittingFor(request: SuggestionRequest, { recipeId, isInWeek, taken }: Swap): readonly PlannableRecipe[] {
  const candidates = candidatesFor(request);
  const types = typesOf(request.recipes.find(({ id }) => id === recipeId)?.tags ?? []);
  const fitting = isInWeek ? candidates.filter(({ tags }) => typesOf(tags) === types) : possibleNext(candidates, [], request);
  return fitting.filter(({ id }) => id !== recipeId && !taken.includes(id));
}

/** With each of the recipes in the week, together with the others there. */
function kronorOverIn(others: readonly PlannableRecipe[], request: SuggestionRequest): KronorOver | undefined {
  const { budget } = request;
  if (budget === undefined) return undefined;
  const priced = pricing(request.recipes, request);
  return (recipe) => Math.ceil(Math.max(0, priced([...others, recipe]).kronor - budget - slack));
}

/** The id of the best recipe to change to. With a budget, those that keep the week within it go first. In the week it is not a third one with the same main ware, if there are others. */
export function replacementFor(request: SuggestionRequest, swap: Swap): string | undefined {
  const others = request.recipes.filter(({ id }) => id !== swap.recipeId && request.inWeek?.some((dish) => dish.id === id));
  const tooMany = (recipe: PlannableRecipe) => (swap.isInWeek ? tooManyOfSame([...others, recipe]) : 0);
  const fitting = fittingFor(request, swap);
  const after = bestAfter(request, swap.isInWeek ? kronorOverIn(others, request) : undefined)(others, fitting);
  return fitting.toSorted((a, b) => tooMany(a) - tooMany(b) || after(a, b))[0]?.id;
}
