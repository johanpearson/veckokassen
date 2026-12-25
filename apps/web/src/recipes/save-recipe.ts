import { supabase } from "../account/supabase";
import { savedRow } from "./ingredient-draft";
import { inOwnWords } from "./own-row";
import type { RecipeDraft } from "./recipe-draft";
import { succeeds } from "./succeeds";

const saved = ({ title, minutes, servings, ingredients, tags }: RecipeDraft) => ({
  title: title.trim(),
  minutes: Number(minutes),
  servings: Number(servings),
  ingredients: ingredients.map(savedRow),
  tags,
});

/** Saves for the whole household. The same link again replaces the recipe. false when it was not saved. */
export const saveRecipe = (draft: RecipeDraft, url: string): Promise<boolean> => succeeds(supabase.rpc("save_recipe", { ...saved(draft), source_url: url }));

/** The same id again replaces the recipe. false when it was not saved. */
export const saveOwnRecipe = (draft: RecipeDraft, id: string): Promise<boolean> =>
  succeeds(supabase.rpc("save_own_recipe", { ...saved({ ...draft, ingredients: draft.ingredients.map(inOwnWords) }), id, own_steps: draft.steps.trim() || null }));
