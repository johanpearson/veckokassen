import { orAfter, supabase } from "../account/supabase";

const weekRecipes = () => supabase.from("week_recipes");

/** The ids of the household's recipes for the week, in the order they were chosen. */
export async function loadWeek(week: string): Promise<string[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = weekRecipes().select("recipe_id").eq("week", week).order("added_at").order("recipe_id");
  const result = await orAfter(15, undefined, asked.overrideTypes<{ recipe_id: string }[], { merge: false }>());
  return result?.data?.map(({ recipe_id: id }) => id) ?? "unreachable";
}

export interface Choice {
  readonly week: string;
  readonly recipeId: string;
  readonly isChosen: boolean;
}

/** false when the database refused, or did not answer in time. */
export async function saveChoice({ week, recipeId, isChosen }: Choice): Promise<boolean> {
  const row = { week, recipe_id: recipeId };
  const change = isChosen ? weekRecipes().upsert(row, { ignoreDuplicates: true }) : weekRecipes().delete().match(row);
  return (await orAfter(15, undefined, change))?.error === null;
}
