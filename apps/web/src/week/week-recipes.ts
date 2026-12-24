import { pendingSaves } from "../account/pending-saves";
import { orAfter, supabase } from "../account/supabase";
import { loadPlan, type WeekPlan } from "./week-plan";

const choices = pendingSaves();

const weekRecipes = () => supabase.from("week_recipes");

export interface LoadedWeek {
  /** In the order they were chosen. */
  readonly recipeIds: readonly string[];
  readonly plan: WeekPlan;
  readonly problem?: "choicesFailed" | undefined;
}

/** The household's recipes and choices for the week. */
export async function loadWeek(week: string): Promise<LoadedWeek | "unreachable"> {
  const [recipeIds, plan] = await Promise.all([loadRecipeIds(week), loadPlan(week)]);
  return recipeIds === "unreachable" || plan === "unreachable" ? "unreachable" : { recipeIds, plan, problem: plan.isChangeLost ? "choicesFailed" : undefined };
}

async function loadRecipeIds(week: string): Promise<string[] | "unreachable"> {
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
