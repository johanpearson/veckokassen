import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { weekTexts } from "./week.texts";

interface WeekRowProps {
  recipes: readonly SavedRecipe[];
  /** Fills the days from Monday, in this order. */
  chosen: readonly string[];
}

export function WeekRow({ recipes, chosen }: WeekRowProps) {
  return (
    <ol className="week-row" aria-label={weekTexts.chosenRecipes}>
      {weekTexts.days.map((day, index) => {
        const recipe = recipes.find(({ id }) => id === chosen[index]);
        return (
          <li key={day}>
            <div>{recipe && <Plate {...plateOf(recipe)} />}</div>
            {day} <span className="visually-hidden">{recipe?.title ?? weekTexts.nothingChosen}</span>
          </li>
        );
      })}
    </ol>
  );
}
