import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { RecipeFacts } from "./RecipeFacts";
import { recipesTexts } from "./recipes.texts";
import { loadSavedRecipes, type SavedRecipe } from "./saved-recipes";

export function SavedRecipes() {
  const [recipes, setRecipes] = useState<SavedRecipe[] | "loading" | "unreachable">("loading");
  useEffect(() => void loadSavedRecipes().then(setRecipes), []);

  if (recipes === "loading") return <p>{recipesTexts.loading}</p>;
  if (recipes === "unreachable") {
    return (
      <>
        <p role="alert">{recipesTexts.unreachable}</p>
        <RetryButton className="text-button" />
      </>
    );
  }
  if (recipes.length === 0) return <p>{recipesTexts.empty}</p>;
  return (
    <ul className="rows">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <h2>
            <a href={`${import.meta.env.BASE_URL}vara-recept/${recipe.id}`}>{recipe.title}</a>
          </h2>
          <RecipeFacts recipe={recipe} />
        </li>
      ))}
    </ul>
  );
}
