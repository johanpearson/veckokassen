import { headingsIn, nameWithoutAmount } from "@veckokassen/domain";
import type { ImportedIngredient, ImportedRecipe } from "./import-recipe";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import type { RecipeDraft } from "./recipe-draft";

export const draftOf = ({ title, minutes, servings, ingredients }: ImportedRecipe): RecipeDraft => ({
  title: title ?? "",
  minutes: String(minutes ?? ""),
  servings: String(servings ?? ""),
  ingredients: draftRows(ingredients),
  steps: "",
  newRow: "",
  tags: null,
});

/** A heading is nothing to buy, so it starts as skipped. */
function draftRows(ingredients: readonly ImportedIngredient[]): IngredientDraft[] {
  const areHeadings = headingsIn(ingredients.map(({ original }) => original));
  return ingredients.map(draftFor).map((draft, index) => (areHeadings[index] ? { ...draft, isSkipped: true, isHeading: true } : draft));
}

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
