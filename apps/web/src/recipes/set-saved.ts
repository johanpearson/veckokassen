import { supabase } from "../account/supabase";
import { succeeds } from "./succeeds";

/** Puts the recipe in Våra recept for the whole household, or takes it away. false when nothing changed. */
export function setSaved({ recipeId, isSaved }: { recipeId: string; isSaved: boolean }): Promise<boolean> {
  const saved = supabase.from("saved_recipes");
  return succeeds(isSaved ? saved.upsert({ recipe_id: recipeId }, { ignoreDuplicates: true }) : saved.delete().eq("recipe_id", recipeId));
}
