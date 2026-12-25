import { canBeSuggested } from "@veckokassen/domain";
import { useMemo } from "react";
import { excludedAmong } from "../exclusions/excluded";
import { ExcludedRecipes } from "../exclusions/ExcludedRecipes";
import { exclusionsTexts } from "../exclusions/exclusions.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { ChooseList } from "./ChooseList";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

const nothingExcluded = { allergies: [], dislikes: [] };

/** Without the recipes that have something the household leaves out. One that is already in the week gets a warning. */
export function ChoosableRecipes({ recipes, week }: { recipes: readonly SavedRecipe[]; week: Week }) {
  const { exclusions = nothingExcluded, recipeIds = [], toggle } = week;
  // Reads every row of every recipe, so not again for each choice.
  const excluded = useMemo(() => excludedAmong(recipes, exclusions), [recipes, exclusions]);
  const hidden = new Set(excluded.map(({ recipe }) => recipe));
  const unsure = excluded.filter(({ exclusion }) => exclusion.reason === "unsure").length;
  return (
    <>
      <div className="exclusion-notes">
        <ExcludedRecipes
          excluded={excluded.filter(({ recipe }) => recipeIds.includes(recipe.id))}
          action={({ recipe }) => (
            <button type="button" className="text-button" aria-label={weekTexts.remove(recipe)} onClick={() => toggle(recipe)}>
              {exclusionsTexts.removeFromWeek}
            </button>
          )}
        />
        {exclusions.allergies.length > 0 && (
          <p className="support">
            {unsure > 0 && <span>{exclusionsTexts.unsure(unsure, exclusions)}</span>} <span>{exclusionsTexts.read}</span>
          </p>
        )}
      </div>
      <ChooseList recipes={recipes.filter((recipe) => canBeSuggested(recipe.ingredients) && !hidden.has(recipe))} week={week} />
    </>
  );
}
