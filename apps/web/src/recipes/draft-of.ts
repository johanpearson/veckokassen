import { nameWithoutAmount } from "@veckokassen/domain";
import type { ImportedIngredient, ImportedRecipe } from "./import-recipe";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import type { RecipeDraft } from "./recipe-draft";

export const draftOf = ({ title, minutes, servings, ingredients }: ImportedRecipe): RecipeDraft => ({
  title: title ?? "",
  minutes: String(minutes ?? ""),
  servings: String(servings ?? ""),
  ingredients: ingredients.map(draftFor),
  steps: "",
  newRow: "",
});

export function draftFor(ingredient: ImportedIngredient): IngredientDraft {
  const { original } = ingredient;
  if (!ingredient.confident) {
    return { original, isOpen: true, isSkipped: false, mayLackAmount: false, item: nameWithoutAmount(original) ?? "", amount: "", unit: "" };
  }
  const { item, amount, unit } = ingredient;
  const written = amount?.toLocaleString("sv-SE", { useGrouping: false }) ?? "";
  const draft: IngredientDraft = { original, isOpen: false, isSkipped: false, mayLackAmount: amount === null, item, amount: written, unit: unit ?? "" };
  return { ...draft, isOpen: whatIsMissing(draft) !== undefined };
}
