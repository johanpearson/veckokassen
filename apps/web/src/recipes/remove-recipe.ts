import { supabase } from "../account/supabase";
import { succeeds } from "./succeeds";

/** Removes the household's own recipe for everyone in it. false when it is still there. */
export const removeRecipe = (id: string): Promise<boolean> => succeeds(supabase.from("recipes").delete().eq("id", id));
