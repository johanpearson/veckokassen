import { supabase } from "../account/supabase";
import { succeeds } from "./succeeds";

interface Notes {
  readonly recipeId: string;
  readonly text: string;
}

/** The household's notes on a recipe. An empty text removes them. false when nothing changed. */
export function saveNotes({ recipeId, text }: Notes): Promise<boolean> {
  const notes = supabase.from("recipe_notes");
  return succeeds(text ? notes.upsert({ recipe_id: recipeId, text }) : notes.delete().eq("recipe_id", recipeId));
}
