import { pendingSaves } from "../account/pending-saves";
import { orAfter, supabase } from "../account/supabase";

const choices = pendingSaves();

const weekRecipes = () => supabase.from("week_recipes");

/** The ids of the household's recipes for the week, in the order they were chosen. */
export async function loadWeek(week: string): Promise<string[] | "unreachable"> {
  await choices.finished();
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

export function saveChoice({ week, recipeId, isChosen }: Choice): Promise<boolean> {
  const row = { week, recipe_id: recipeId };
  return choices.save(isChosen ? weekRecipes().upsert(row, { ignoreDuplicates: true }) : weekRecipes().delete().match(row));
}
