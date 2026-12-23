import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { RecipeList } from "./RecipeList";
import { recipesTexts } from "./recipes.texts";
import { loadSavedRecipes, type SavedRecipe } from "./saved-recipes";

export function SavedRecipes() {
  const [recipes, setRecipes] = useState<SavedRecipe[] | "loading" | "unreachable">("loading");
  useEffect(() => void loadSavedRecipes().then(setRecipes), []);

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
