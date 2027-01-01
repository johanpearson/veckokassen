import type { SavedRecipe } from "../recipes/saved-recipes";
import { lunchboxesTexts } from "./lunchboxes.texts";
import type { Week } from "./use-week";
import { dishesIn, weekLunchboxes } from "./week-lunchboxes";
import "./LackingDish.css";

/** The lunch boxes that no dish has. Hidden while the card for them is open, since that says it too. */
export function LackingDish({ week, recipes }: { week: Week; recipes: readonly SavedRecipe[] }) {
  const { withoutDish } = weekLunchboxes(week, recipes);
  return <output className="lacking-dish">{withoutDish > 0 && lunchboxesTexts.withoutDish(withoutDish, dishesIn(week, recipes), lunchboxesTexts.cardBelow)}</output>;
}
