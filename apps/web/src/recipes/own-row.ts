import { nameOf, parseIngredient } from "@veckokassen/domain";
import { draftFor } from "./draft-of";
import type { ImportedIngredient } from "./import-recipe";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import type { RecipeDraft } from "./recipe-draft";

/** A row that the household writes. "salt" is fine without an amount, but fat and sugar count in price and nutrition. */
export function ownRow(original: string): IngredientDraft {
  const draft = { ...draftFor(understand(original)), mustHaveAmount: /^(?:smör|socker|\p{L}*olja)$/iu.test(original) };
  return { ...draft, isOpen: whatIsMissing(draft) !== undefined };
}

function understand(original: string): ImportedIngredient {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return parsed;
  return { confident: true, original, item: nameOf(parsed), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}

/** Moves the ingredient that is being written to the list. */
export function withNewRow(draft: RecipeDraft): RecipeDraft {
  const written = draft.newRow.trim();
  return written ? { ...draft, ingredients: [...draft.ingredients, ownRow(written)], newRow: "" } : draft;
}
