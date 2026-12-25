import type { RecipeTag } from "@veckokassen/domain";
import { supabase } from "../account/supabase";
import { succeeds } from "./succeeds";

/** For the whole household. false when nothing was saved, also when somebody has removed the recipe. */
export const saveTags = ({ recipeId, tags }: { recipeId: string; tags: readonly RecipeTag[] }): Promise<boolean> =>
  succeeds(supabase.from("recipes").update({ tags }).eq("id", recipeId).select("id").single());
