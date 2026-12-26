import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { dayOf, type Dishes } from "./week-days";
import { weekTexts } from "./week.texts";

interface WeekRowProps {
  recipes: readonly SavedRecipe[];
  week: Partial<Dishes>;
}

/** Every day, also those without a dish. */
export function WeekRow({ recipes, week: { recipeIds = [], dishes = [] } }: WeekRowProps) {
  return (
    <ol className="week-row" aria-label={weekTexts.chosenRecipes}>
      {weekTexts.days.map((day, index) => {
        const recipe = recipes.find(({ id }) => recipeIds.includes(id) && dayOf(dishes, id) === index + 1);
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
