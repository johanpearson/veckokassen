import type { ReactNode } from "react";
import type { ExcludedRecipe } from "./excluded";
import { exclusionsTexts } from "./exclusions.texts";

interface ExcludedRecipesProps {
  excluded: readonly ExcludedRecipe[];
  /** Where they are, when that is not clear from the screen. */
  place?: string;
  /** What to do about it. */
  action: (excluded: ExcludedRecipe) => ReactNode;
}

/** Warns about recipes that were put in the week before the household left something out. */
export function ExcludedRecipes({ excluded, place, action }: ExcludedRecipesProps) {
  return excluded.map((each) => (
    <div key={each.recipe.id} role="alert" className="excluded">
      <p>
        {place}
        {exclusionsTexts.reason(each.recipe, each.exclusion)} <span className="support">{exclusionsTexts.row(each.exclusion)}</span>
      </p>
      {action(each)}
    </div>
  ));
}
