import "../components/Surface.css";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { LunchboxChoices } from "./LunchboxChoices";
import type { Week } from "./use-week";
import { dishesIn } from "./week-lunchboxes";

/** Which dishes the lunch boxes come from. The person can choose others, or split them. */
export function WeekLunchboxes({ week, recipes }: { week: Week; recipes: readonly SavedRecipe[] }) {
  const { plan, recipeIds = [], chooseLunchboxes } = week;
  if (!plan || plan.lunchboxes === 0) return null;
  const chosen = recipeIds.flatMap((id) => recipes.find((recipe) => recipe.id === id) ?? []);
  return (
    <div className="surface-milk lunchboxes">
      <LunchboxChoices wanted={plan.lunchboxes} dishes={dishesIn(week, recipes)} recipes={chosen} onChoose={chooseLunchboxes} />
    </div>
  );
}
