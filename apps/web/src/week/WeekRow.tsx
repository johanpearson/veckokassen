import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { weekTexts } from "./week.texts";

interface WeekRowProps {
  recipes: readonly SavedRecipe[];
  /** Fills the days from Monday, in this order. */
  chosen: readonly string[];
  /** undefined until the week is loaded. */
  dinners: number | undefined;
}

export function WeekRow({ recipes, chosen, dinners = weekTexts.days.length }: WeekRowProps) {
  // Also those that were chosen before the household wanted fewer dinners, since the shopping list has them.
  const days = weekTexts.days.slice(0, Math.max(dinners, chosen.length));
  return (
    <ol className="week-row" aria-label={weekTexts.chosenRecipes}>
      {days.map((day, index) => {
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
