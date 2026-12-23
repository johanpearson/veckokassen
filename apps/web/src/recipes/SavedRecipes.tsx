import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { RecipeList } from "./RecipeList";
import { recipesTexts } from "./recipes.texts";
import { loadSavedRecipes, type SavedRecipe } from "./saved-recipes";

/** Shown at once when the person comes back, while the list is fetched again. */
let latest: SavedRecipe[] | undefined;

export function SavedRecipes() {
  const [recipes, setRecipes] = useState<SavedRecipe[] | "loading" | "unreachable">(() => latest ?? "loading");
  useEffect(() => {
    void loadSavedRecipes().then((loaded) => {
      if (loaded !== "unreachable") latest = loaded;
      setRecipes(latest ?? loaded);
    });
  }, []);

  if (recipes === "loading") return <p className="content">{recipesTexts.loading}</p>;
  if (recipes === "unreachable") {
    return (
      <div className="content">
        <p role="alert">{recipesTexts.unreachable}</p>
        <RetryButton className="text-button" />
      </div>
    );
  }
  return <RecipeList recipes={recipes} />;
}
