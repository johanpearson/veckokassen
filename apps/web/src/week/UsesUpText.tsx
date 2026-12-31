import { toUseUp, usesOf } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

/** What the household has said that it wants to use up, and the recipe does. */
export function UsesUpText({ recipe, plan }: { recipe: SavedRecipe; plan: Week["plan"] }) {
  const wares = usesOf(recipe, toUseUp(plan?.useUp ?? []).useUp);
  return wares.length > 0 && <p className="support">{weekTexts.usesUp(wares)}</p>;
}
