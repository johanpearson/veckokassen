import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

export function WeekToggle({ week, recipe, isChosen }: { week: Week; recipe: SavedRecipe; isChosen: boolean }) {
  return (
    <button type="button" className={isChosen ? "text-button" : "main-button"} disabled={!week.recipeIds} onClick={() => week.toggle(recipe)}>
      {isChosen ? weekTexts.takeAway : weekTexts.add}
    </button>
  );
}
