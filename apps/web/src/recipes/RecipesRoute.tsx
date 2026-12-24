import { useCallback, useEffect, useState } from "react";
import { recall } from "../navigation/memory";
import { goTo } from "../navigation/navigation";
import type { ImportedRecipe } from "./import-recipe";
import { ImportedScreen } from "./ImportedScreen";
import { OwnRecipeScreen } from "./OwnRecipeScreen";
import { recipesUrl } from "./recipes-url";
import { RecipesScreen } from "./RecipesScreen";

/** Våra recept and the two ways to add a recipe to it. */
export function RecipesRoute({ step }: { step: string | undefined }) {
  const [isJustSaved, setIsJustSaved] = useState(false);
  const forgetSaved = useCallback(() => setIsJustSaved(false), []);
  const { imported } = recall<{ imported: ImportedRecipe }>();
  // Without a fetched recipe there is nothing to review, only an old address.
  const isOldAddress = step === "granska" && !imported;
  useEffect(() => {
    if (isOldAddress) goTo({ path: recipesUrl });
  }, [isOldAddress]);

  if (step === "nytt") return <OwnRecipeScreen backTo={recipesUrl} onSaved={(id) => goTo({ path: `${recipesUrl}/${id}`, isReplacing: true })} />;
  if (step === "granska" && imported) return <ImportedScreen recipe={imported} onSaved={showInList} />;
  return <RecipesScreen isJustSaved={isJustSaved} onShown={forgetSaved} />;

  function showInList() {
    setIsJustSaved(true);
    goTo({ path: recipesUrl });
  }
}
