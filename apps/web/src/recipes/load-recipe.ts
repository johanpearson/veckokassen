import type { Unit } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";

export type RecipeRow =
  | { status: "clear"; original: string; item: string; amount: number | null; unit: Unit | null }
  | { status: "skipped" | "unsure"; original: string };

export interface Recipe {
  id: string;
  title: string;
  minutes: number;
  servings: number;
  /** null when the recipe is not from the web. */
  url: string | null;
  ingredients: RecipeRow[];
  isSaved: boolean;
  notes: string;
}

interface Answer extends Omit<Recipe, "isSaved" | "notes"> {
  saved_recipes: unknown[];
  recipe_notes: { text: string }[];
}

const columns = "id, title, minutes, servings, url:source_url, ingredients:recipe_ingredients(original, status, item, amount, unit), saved_recipes(recipe_id), recipe_notes(text)";

/** The database only returns recipes, hearts and notes that the household may see. */
export async function loadRecipe(id: string): Promise<Recipe | "missing" | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = supabase.from("recipes").select(columns).eq("id", id).order("position", { referencedTable: "ingredients" }).maybeSingle();
  const result = await orAfter(15, undefined, asked.overrideTypes<Answer, { merge: false }>());
  if (!result || result.error) return "unreachable";
  if (!result.data) return "missing";
  const { saved_recipes: hearts, recipe_notes: notes, ...recipe } = result.data;
  return { ...recipe, isSaved: hearts.length > 0, notes: notes[0]?.text ?? "" };
}
