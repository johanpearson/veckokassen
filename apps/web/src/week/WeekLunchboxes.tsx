import { lunchboxesIn, maxLunchboxes } from "@veckokassen/domain";
import { Stepper } from "../design/Stepper";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { lunchboxesTexts } from "./lunchboxes.texts";
import type { Week } from "./use-week";
import { dishesIn } from "./week-lunchboxes";

/** Which dishes the lunch boxes come from. The person can choose others, or split them. */
export function WeekLunchboxes({ week, recipes }: { week: Week; recipes: readonly SavedRecipe[] }) {
  const { plan, recipeIds = [], chooseLunchboxes } = week;
  if (!plan || plan.lunchboxes === 0) return null;
  const wanted = plan.lunchboxes;
  const dishes = dishesIn(week, recipes);
  const lunchboxes = lunchboxesIn(wanted, dishes);
  const chosen = recipeIds.flatMap((id) => recipes.find((recipe) => recipe.id === id) ?? []);
  return (
    <div className="lunchboxes">
      <details className="folded">
        <summary>
          {lunchboxesTexts.title}
          <span className="support">{lunchboxesTexts.summary(lunchboxes, chosen)}</span>
        </summary>
        {chosen.map(({ id, title }) => (
          <Stepper key={id} label={title} value={lunchboxes.inDish.get(id) ?? 0} min={0} max={maxLunchboxes({ wanted, dishes, id })} onChange={(count) => chooseLunchboxes({ recipeId: id, lunchboxes: count })} />
        ))}
      </details>
      <output>{lunchboxes.withoutDish > 0 && lunchboxesTexts.withoutDish(lunchboxes.withoutDish, dishes)}</output>
    </div>
  );
}
