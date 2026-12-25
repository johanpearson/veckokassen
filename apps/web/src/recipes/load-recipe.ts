import { orAfter, supabase } from "../account/supabase";
import { readAgain } from "./read-again";
import { recipeColumns, type SavedRecipe } from "./saved-recipes";

export interface Recipe extends SavedRecipe {
  /** Only the household's own words, or the starter pack's. */
  steps: string | null;
  isSaved: boolean;
  notes: string;
}

interface Answer extends Omit<Recipe, "isSaved" | "notes"> {
  saved_recipes: unknown[];
  recipe_notes: { text: string }[];
}

const columns = `${recipeColumns}, steps:own_steps, saved_recipes(recipe_id), recipe_notes(text)` as const;

/** The database only returns recipes, hearts and notes that the household may see. */
export async function loadRecipe(id: string): Promise<Recipe | "missing" | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = supabase.from("recipes").select(columns).eq("id", id).order("position", { referencedTable: "ingredients" }).maybeSingle();
  const result = await orAfter(15, undefined, asked.overrideTypes<Answer, { merge: false }>());
  if (!result || result.error) return "unreachable";
  if (!result.data) return "missing";
  const { saved_recipes: hearts, recipe_notes: notes, ...recipe } = result.data;
  return { ...readAgain(recipe), isSaved: hearts.length > 0, notes: notes[0]?.text ?? "" };
}
