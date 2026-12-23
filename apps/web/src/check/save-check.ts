import { orAfter, supabase } from "../account/supabase";
import type { Check, CheckedRecipe } from "./sample";

const alreadyExists = "23505";

/** "conflict" when the recipe has been checked by someone else since it was fetched, and then nothing is saved. */
export async function saveCheck({ id, check: before }: CheckedRecipe, check: Check): Promise<"saved" | "conflict" | "failed"> {
  const table = supabase.from("recipe_checks");
  const change = before ? table.update(check).eq("recipe_id", id) : table.insert({ recipe_id: id, ...check });
  const result = await orAfter(15, undefined, change);
  if (result?.error?.code === alreadyExists) return "conflict";
  return result?.error === null ? "saved" : "failed";
}
