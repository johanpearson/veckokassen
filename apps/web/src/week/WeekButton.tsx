import { canBeSuggested, exclusionOf } from "@veckokassen/domain";
import { exclusionsTexts } from "../exclusions/exclusions.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { WeekProblem } from "./WeekProblem";
import { WeekToggle } from "./WeekToggle";
import { weekTexts } from "./week.texts";

/** Puts the shown recipe in the week, or takes it away. */
export function WeekButton({ week, recipe }: { week: Week; recipe: SavedRecipe }) {
  if (!canBeSuggested(recipe.ingredients)) return null;
  const isChosen = week.recipeIds?.includes(recipe.id) ?? false;
  const exclusion = week.exclusions && exclusionOf(recipe.ingredients, week.exclusions);
  return (
    <div className="week-button">
      <output>{isChosen && weekTexts.isIn(week)}</output>
      <WeekProblem problem={week.problem} />
      {exclusion && <p>{exclusionsTexts.why(recipe, exclusion, isChosen)}</p>}
      {(isChosen || !exclusion) && <WeekToggle week={week} recipe={recipe} isChosen={isChosen} />}
    </div>
  );
}
