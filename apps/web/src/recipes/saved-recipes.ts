import type { Allergy, RecipeTag } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";
import type { SavedRow } from "./ingredient-draft";
import { readAgain } from "./read-again";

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
  /** null when it is not from ReceptAPI. */
  receptapiSlug: string | null;
  /** What ReceptAPI says that it contains. */
  statedAllergies: readonly Allergy[];
  addedAt: string;
  ingredients: RecipeRow[];
  /** null when nobody has chosen, see tagsOf. */
  tags: readonly RecipeTag[] | null;
}

export const recipeColumns =
  "id, title, minutes, servings, tags, url:source_url, householdId:household_id, receptapiSlug:receptapi_slug, statedAllergies:stated_allergies, addedAt:added_at, ingredients:recipe_ingredients(original, status, item, amount, unit)";

let changes = 0;
/** After a change, and when the account is signed out: the next one may belong to another household. */
export const forgetSavedRecipes = () => void (changes += 1);

function recipeSource<T extends SavedRecipe>(columns: string) {
  let latest: { recipes: T[]; changes: number } | undefined;
  return {
    /** Shown at once when the person comes back to the list, while it is fetched again. */
    latest: () => (latest?.changes === changes ? latest.recipes : undefined),
    /** In alphabetical order. */
    async load(): Promise<T[] | "unreachable"> {
      if (!navigator.onLine) return "unreachable";
      const before = changes;
      const asked = supabase.from("recipes").select(columns).order("position", { referencedTable: "ingredients" });
      const result = await orAfter(15, undefined, asked.overrideTypes<T[], { merge: false }>());
      const recipes = result?.data?.map(readAgain).sort((a, b) => a.title.localeCompare(b.title, "sv"));
      // Counted from before the question, since an answer from before a change is already old.
      if (recipes) latest = { recipes, changes: before };
      return recipes ?? "unreachable";
    },
  };
}
export type RecipeSource<T extends SavedRecipe> = ReturnType<typeof recipeSource<T>>;

export interface AnyRecipe extends SavedRecipe {
  /** One row when the household has given it a heart, or else none. */
  hearts: readonly object[];
}

/** The recipes in Våra recept. */
export const savedRecipes = recipeSource<SavedRecipe>(`${recipeColumns}, saved_recipes!inner()`);
/** Every recipe that the household may see. */
export const allRecipes = recipeSource<AnyRecipe>(`${recipeColumns}, hearts:saved_recipes(recipe_id)`);
