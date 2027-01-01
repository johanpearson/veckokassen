import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { dayOf } from "./week-days";
import { weekTexts } from "./week.texts";

interface WeekRowProps {
  recipes: readonly SavedRecipe[];
  week: Partial<Pick<Week, "recipeIds" | "dishes" | "firstDay">>;
}

/** Every day, also those without a dish. One that has passed looks like nothing to fill. */
export function WeekRow({ recipes, week: { recipeIds = [], dishes = [], firstDay = 1 } }: WeekRowProps) {
  return (
    <ol className="week-row" aria-label={weekTexts.chosenRecipes}>
      {weekTexts.days.map((day, index) => {
        const recipe = recipes.find(({ id }) => recipeIds.includes(id) && dayOf(dishes, id) === index + 1);
        const hasBeen = !recipe && index + 1 < firstDay;
        return (
          <li key={day} className={hasBeen ? "has-been" : undefined}>
            <div>{recipe && <Plate {...plateOf(recipe)} />}</div>
            {day} <span className="visually-hidden">{recipe?.title ?? (hasBeen ? weekTexts.hasBeen : weekTexts.nothingChosen)}</span>
          </li>
        );
      })}
    </ol>
  );
}
