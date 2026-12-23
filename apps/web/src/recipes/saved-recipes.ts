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

/** Shown at once when the person comes back to the list, while it is fetched again. */
let latest: SavedRecipe[] | undefined;
let changes = 0;
export const latestSavedRecipes = () => latest;

/** After a change, and when the account is signed out: the next one may belong to another household. */
export function forgetSavedRecipes() {
  latest = undefined;
  changes += 1;
}

/** The recipes in Våra recept, in alphabetical order. */
export async function loadSavedRecipes(): Promise<SavedRecipe[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const before = changes;
  const saved = supabase.from("recipes").select(`${recipeColumns}, saved_recipes!inner()`).order("position", { referencedTable: "ingredients" });
  const result = await orAfter(15, undefined, saved.overrideTypes<SavedRecipe[], { merge: false }>());
  const recipes = result?.data?.sort((a, b) => a.title.localeCompare(b.title, "sv"));
  // An answer from before the change is already old.
  if (recipes && before === changes) latest = recipes;
  return recipes ?? "unreachable";
}
