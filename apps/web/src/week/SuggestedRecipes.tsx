import type { AnyRecipe } from "../recipes/saved-recipes";
import { Suggestions } from "./Suggestions";
import { choicesOf } from "./suggestion-for";
import { rememberedFor } from "./use-suggestion";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface SuggestedRecipesProps {
  /** Every recipe that the household can choose. */
  recipes: readonly AnyRecipe[];
  isFresh: boolean;
  week: Week;
}

/** Waits for what the suggestions are made from. Starts again if someone in the household changes the choices meanwhile. */
export function SuggestedRecipes({ recipes, isFresh, week }: SuggestedRecipesProps) {
  const isReady = isFresh && week.recipeIds !== undefined;
  if (isReady || rememberedFor(week)) return <Suggestions key={week.plan && choicesOf(week)} recipes={recipes} isReady={isReady} week={week} />;
  return !week.problem && <p className="content">{weekTexts.suggesting}</p>;
}
