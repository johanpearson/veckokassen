import { orAfter, supabase } from "../account/supabase";

export interface SavedRecipe {
  id: string;
  title: string;
  minutes: number;
  servings: number;
  /** null when the recipe is not from the web. */
  url: string | null;
}

/** The recipes in Våra recept, in alphabetical order. */
export async function loadSavedRecipes(): Promise<SavedRecipe[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const saved = supabase.from("recipes").select("id, title, minutes, servings, url:source_url, saved_recipes!inner()");
  const result = await orAfter(15, undefined, saved.overrideTypes<SavedRecipe[], { merge: false }>());
  return result?.data?.sort((a, b) => a.title.localeCompare(b.title, "sv")) ?? "unreachable";
}
