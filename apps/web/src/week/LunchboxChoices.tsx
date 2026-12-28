import { type LunchboxDish, lunchboxesIn, maxLunchboxes } from "@veckokassen/domain";
import { Stepper } from "../design/Stepper";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { lunchboxesTexts } from "./lunchboxes.texts";
import type { LunchboxChoice } from "./week-recipes";

interface LunchboxChoicesProps {
  title?: string;
  /** For the week. */
  wanted: number;
  dishes: readonly LunchboxDish[];
  /** The same dishes, in the same order. */
  recipes: readonly SavedRecipe[];
  onChoose: (choice: Omit<LunchboxChoice, "week">) => void;
}

/** How many lunch boxes each dish has, and those that no dish has. */
export function LunchboxChoices({ title = lunchboxesTexts.title, wanted, dishes, recipes, onChoose }: LunchboxChoicesProps) {
  const lunchboxes = lunchboxesIn(wanted, dishes);
  return (
    <>
      <details className="folded">
        <summary>
          {title}
          <span className="support">{lunchboxesTexts.summary(lunchboxes, recipes)}</span>
        </summary>
        {recipes.map(({ id, title: dish }) => (
          <Stepper key={id} label={dish} value={lunchboxes.inDish.get(id) ?? 0} min={0} max={maxLunchboxes({ wanted, dishes, id })} onChange={(count) => onChoose({ recipeId: id, lunchboxes: count })} />
        ))}
      </details>
      <output>{lunchboxes.withoutDish > 0 && lunchboxesTexts.withoutDish(lunchboxes.withoutDish, dishes, title)}</output>
    </>
  );
}
