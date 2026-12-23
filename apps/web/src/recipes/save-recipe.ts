import { orAfter, supabase } from "../account/supabase";
import { savedRow } from "./ingredient-draft";
import type { RecipeDraft } from "./recipe-draft";

/** Saves for the whole household. The same link again replaces the recipe. false when it was not saved. */
export async function saveRecipe({ title, minutes, servings, ingredients }: RecipeDraft, url: string): Promise<boolean> {
  const recipe = { title: title.trim(), source_url: url, minutes: Number(minutes), servings: Number(servings), ingredients: ingredients.map(savedRow) };
  const result = await orAfter(15, undefined, supabase.rpc("save_recipe", recipe));
  return result?.error === null;
}
