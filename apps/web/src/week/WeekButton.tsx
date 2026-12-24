import { canBeSuggested } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { WeekProblem } from "./WeekProblem";
import { weekTexts } from "./week.texts";

/** Puts the shown recipe in the week, or takes it away. */
export function WeekButton({ week, recipe }: { week: Week; recipe: SavedRecipe }) {
  if (!canBeSuggested(recipe.ingredients)) return null;
  const isChosen = week.recipeIds?.includes(recipe.id);
  return (
    <div className="week-button">
      <output>{isChosen && weekTexts.isIn(week)}</output>
      <WeekProblem problem={week.problem} />
      <button type="button" className={isChosen ? "text-button" : "main-button"} disabled={!week.recipeIds} onClick={() => week.toggle(recipe)}>
        {isChosen ? weekTexts.takeAway : weekTexts.add}
      </button>
    </div>
  );
}
