import { wishesMet } from "@veckokassen/domain";
import { planTexts } from "../plan/plan.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import type { Week } from "./use-week";

/** What the household has chosen under Gärna, and the recipe is. */
export function WishesText({ recipe, plan }: { recipe: SavedRecipe; plan: Week["plan"] }) {
  const met = plan ? wishesMet({ ...recipe, tags: tagsOf(recipe) }, plan) : [];
  return met.length > 0 && <p className="support">{planTexts.wishesMet(met)}</p>;
}
