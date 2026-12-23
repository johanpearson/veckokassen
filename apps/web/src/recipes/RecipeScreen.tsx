import { useCallback, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { goTo } from "../navigation/navigation";
import { isOwn } from "./is-own";
import { loadRecipe, type Recipe } from "./load-recipe";
import { OwnRecipeActions } from "./OwnRecipeActions";
import { OwnRecipeScreen } from "./OwnRecipeScreen";
import { RecipeField } from "./RecipeField";
import { RecipeIngredients } from "./RecipeIngredients";
import { RecipeNotes } from "./RecipeNotes";
import { recipeTexts } from "./recipe.texts";
import { recipesUrl } from "./recipes-url";

export function RecipeScreen({ id, isEditing }: { id: string; isEditing: boolean }) {
  const [recipe, setRecipe] = useState<Recipe | "loading" | "missing" | "unreachable">("loading");
  const load = useCallback(() => void loadRecipe(id).then(setRecipe), [id]);
  useEffect(load, [load]);
  const showSaved = () => {
    setRecipe("loading");
    load();
    goTo({ path: `${recipesUrl}/${id}` });
  };

  if (typeof recipe === "string") {
    return (
      <main className="page content">
        <h1 className="recipe-title">{recipeTexts[recipe]}</h1>
        {recipe === "unreachable" && <RetryButton className="text-button" />}
        <a className="source" href={recipesUrl}>
          {recipeTexts.back}
        </a>
      </main>
    );
  }
  if (isEditing && isOwn(recipe)) return <OwnRecipeScreen recipe={recipe} onSaved={showSaved} />;
  return (
    <div className="page">
      <RecipeField recipe={recipe} />
      <main className="content recipe">
        <div>
          <h1 className="recipe-title">{recipe.title}</h1>
          <p className="support">{recipeTexts.facts(recipe)}</p>
        </div>
        <RecipeIngredients rows={recipe.ingredients} />
        <p className="support">{recipeTexts.allergy(recipe)}</p>
        {recipe.steps && (
          <section>
            <h2>{recipeTexts.steps}</h2>
            <p className="steps">{recipe.steps}</p>
          </section>
        )}
        <RecipeNotes recipe={recipe} onSaved={(notes) => setRecipe({ ...recipe, notes })} />
        {recipe.url && (
          <a className="main-button" href={recipe.url} target="_blank" rel="noreferrer">
            {recipeTexts.stepsAt(recipe.url)}
          </a>
        )}
        {isOwn(recipe) && <OwnRecipeActions id={recipe.id} />}
      </main>
    </div>
  );
}
