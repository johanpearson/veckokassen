import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { loadRecipe, type Recipe } from "./load-recipe";
import { RecipeField } from "./RecipeField";
import { RecipeIngredients } from "./RecipeIngredients";
import { RecipeNotes } from "./RecipeNotes";
import { recipeTexts } from "./recipe.texts";

export function RecipeScreen({ id }: { id: string }) {
  const [recipe, setRecipe] = useState<Recipe | "loading" | "missing" | "unreachable">("loading");
  useEffect(() => void loadRecipe(id).then(setRecipe), [id]);

  if (typeof recipe === "string") {
    return (
      <main className="page content">
        <h1 className="recipe-title">{recipeTexts[recipe]}</h1>
        {recipe === "unreachable" && <RetryButton className="text-button" />}
        <a className="source" href={`${import.meta.env.BASE_URL}vara-recept`}>
          {recipeTexts.back}
        </a>
      </main>
    );
  }
  return (
    <div className="page">
      <RecipeField recipe={recipe} />
      <main className="content recipe">
        <div>
          <h1 className="recipe-title">{recipe.title}</h1>
          <p className="support">{recipeTexts.facts(recipe)}</p>
        </div>
        <RecipeIngredients rows={recipe.ingredients} />
        <p className="support">{recipeTexts.allergy}</p>
        <RecipeNotes recipe={recipe} />
        {recipe.url && (
          <a className="main-button" href={recipe.url} target="_blank" rel="noreferrer">
            {recipeTexts.steps(recipe.url)}
          </a>
        )}
      </main>
    </div>
  );
}
