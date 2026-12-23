import { useState } from "react";
import type { Recipe } from "./load-recipe";
import { emptyDraft, ownDraft } from "./own-draft";
import { ownRecipeTexts } from "./own-recipe.texts";
import { OwnRecipeFields } from "./OwnRecipeFields";
import { RecipeForm } from "./RecipeForm";
import { saveOwnRecipe } from "./save-recipe";

interface OwnRecipeScreenProps {
  /** Without it, the recipe is new. */
  recipe?: Recipe;
  onSaved: (id: string) => void;
  onBack: () => void;
}

export function OwnRecipeScreen({ recipe, onSaved, onBack }: OwnRecipeScreenProps) {
  const [id] = useState(() => recipe?.id ?? crypto.randomUUID());
  return (
    <RecipeForm
      title={recipe ? ownRecipeTexts.changeTitle : ownRecipeTexts.newTitle}
      back={ownRecipeTexts.back}
      start={recipe ? ownDraft(recipe) : emptyDraft}
      save={(draft) => saveOwnRecipe(draft, id)}
      onSaved={() => onSaved(id)}
      onBack={onBack}
    >
      {(part) => <OwnRecipeFields {...part} />}
    </RecipeForm>
  );
}
