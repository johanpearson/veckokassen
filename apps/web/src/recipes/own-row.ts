import { nameOf, parseIngredient } from "@veckokassen/domain";
import { draftFor } from "./draft-of";
import type { ImportedIngredient } from "./import-recipe";
import { importedTexts } from "./imported.texts";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import type { RecipeDraft } from "./recipe-draft";

/** A row that the household writes. */
export function ownRow(original: string): IngredientDraft {
  const draft = { ...draftFor(understand(original)), isOwn: true };
  return { ...draft, isOpen: whatIsMissing(draft) !== undefined };
}

export function understand(original: string): ImportedIngredient {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return parsed;
  return { confident: true, original, item: nameOf(parsed), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}

/** The household changes its own recipe, so a changed row gets a new text. A comment stays, since it may be about an allergy. */
export function inOwnWords(row: IngredientDraft): IngredientDraft {
  const parsed = parseIngredient(row.original);
  const hasMoreToSay = !parsed.confident || parsed.notes.length > 0;
  const now = importedTexts.understood(row);
  return hasMoreToSay || now === importedTexts.understood(ownRow(row.original)) ? row : { ...row, original: now };
}

/** Moves the ingredient that is being written to the list. */
export function withNewRow(draft: RecipeDraft): RecipeDraft {
  const written = draft.newRow.trim();
  return written ? { ...draft, ingredients: [...draft.ingredients, ownRow(written)], newRow: "" } : draft;
}
