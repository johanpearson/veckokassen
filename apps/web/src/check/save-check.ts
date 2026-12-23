import { supabase } from "../account/supabase";
import { succeeds } from "../recipes/succeeds";
import type { Check } from "./sample";

/** false when it was not saved. A second check of the same recipe replaces the first. */
export const saveCheck = (recipeId: string, check: Check): Promise<boolean> =>
  succeeds(supabase.from("recipe_checks").upsert({ recipe_id: recipeId, ...check }, { onConflict: "household_id,recipe_id" }));
