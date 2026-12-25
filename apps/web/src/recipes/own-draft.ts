import { draftFor } from "./draft-of";
import type { Recipe } from "./load-recipe";
import type { RecipeDraft } from "./recipe-draft";

export const emptyDraft: RecipeDraft = { title: "", minutes: "", servings: "", ingredients: [], steps: "", newRow: "", tags: null };

/** The household's own recipe, to be changed. */
export const ownDraft = ({ title, minutes, servings, ingredients, steps, tags }: Recipe): RecipeDraft => ({
  title,
  minutes: String(minutes),
  servings: String(servings),
  ingredients: ingredients.map((row) => ({ ...draftFor(row.status === "clear" ? { ...row, confident: true } : { ...row, confident: false }), isOwn: true })),
  steps: steps ?? "",
  newRow: "",
  tags,
});
