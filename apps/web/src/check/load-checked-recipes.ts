import { orAfter, supabase } from "../account/supabase";
import { recipeColumns } from "../recipes/saved-recipes";
import type { Check, CheckedRecipe } from "./sample";

interface Answer extends Omit<CheckedRecipe, "check"> {
  checks: Check[];
}

/** The recipes the household may see, with its own checks. */
export async function loadCheckedRecipes(): Promise<CheckedRecipe[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = supabase.from("recipes").select(`${recipeColumns}, checks:recipe_checks(total, unsure, wrong)`).order("title").order("position", { referencedTable: "ingredients" });
  const result = await orAfter(15, undefined, asked.overrideTypes<Answer[], { merge: false }>());
  return result?.data?.map(({ checks, ...recipe }) => ({ ...recipe, check: checks[0] })) ?? "unreachable";
}
