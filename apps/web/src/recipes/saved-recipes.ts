import { orAfter, supabase } from "../account/supabase";
import type { SavedRow } from "./ingredient-draft";

/** Only a shared recipe can have an unsure row. */
export type RecipeRow = SavedRow | { status: "unsure"; original: string };

export interface SavedRecipe {
  id: string;
  title: string;
  minutes: number;
  servings: number;
  /** null when the recipe is not from the web. */
  url: string | null;
  /** null when the recipe is shared by all households. */
  householdId: string | null;
  ingredients: RecipeRow[];
}

export const recipeColumns =
  "id, title, minutes, servings, url:source_url, householdId:household_id, ingredients:recipe_ingredients(original, status, item, amount, unit)";

/** The recipes in Våra recept, in alphabetical order. */
export async function loadSavedRecipes(): Promise<SavedRecipe[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const saved = supabase.from("recipes").select(`${recipeColumns}, saved_recipes!inner()`).order("position", { referencedTable: "ingredients" });
  const result = await orAfter(15, undefined, saved.overrideTypes<SavedRecipe[], { merge: false }>());
  return result?.data?.sort((a, b) => a.title.localeCompare(b.title, "sv")) ?? "unreachable";
}
