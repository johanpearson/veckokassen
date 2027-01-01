import { toUseUp, usingUp } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

/** What the household wants to use up and no dish in the week does. Nothing for an empty week. */
export function NotUsedUp({ week, recipes }: { week: Week; recipes: readonly SavedRecipe[] }) {
  const { recipeIds = [], plan } = week;
  const wares = usingUp(toUseUp(plan?.useUp ?? []).useUp).unusedIn(recipes.filter(({ id }) => recipeIds.includes(id)));
  return <output className="not-used-up">{recipeIds.length > 0 && wares.length > 0 && weekTexts.notUsedUp(wares, plan)}</output>;
}
