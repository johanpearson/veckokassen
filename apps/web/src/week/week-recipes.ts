import { pendingSaves } from "../account/pending-saves";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import { type LoadedExclusions, loadExclusions } from "../exclusions/exclusions";
import { weekBefore } from "./iso-week";
import { loadPlan, type WeekPlan } from "./week-plan";

const saves = pendingSaves();

const weekRecipes = () => supabase.from("week_recipes");

export interface LoadedWeek {
  /** In the order they were chosen. */
  readonly recipeIds: readonly string[];
  /** What the household had the week before. */
  readonly lastWeekIds: readonly string[];
  readonly plan: WeekPlan;
  readonly exclusions: LoadedExclusions;
  readonly problem?: "choicesFailed" | undefined;
}

/** The household's recipes and choices for the week. */
export async function loadWeek(week: string): Promise<LoadedWeek | "unreachable"> {
  const [recipes, choices] = await Promise.all([loadBothWeeks([week, weekBefore(week)]), loadChoices(week)]);
  return recipes === "unreachable" || choices === "unreachable" ? "unreachable" : { ...recipes, ...choices };
}

async function loadBothWeeks([week, before]: readonly [string, string]): Promise<Pick<LoadedWeek, "recipeIds" | "lastWeekIds"> | "unreachable"> {
  const [recipeIds, lastWeekIds] = await Promise.all([loadRecipeIds(week), loadRecipeIds(before)]);
  return recipeIds === "unreachable" || lastWeekIds === "unreachable" ? "unreachable" : { recipeIds, lastWeekIds };
}

/** What is chosen on the start screen. */
async function loadChoices(week: string): Promise<Omit<LoadedWeek, "recipeIds" | "lastWeekIds"> | "unreachable"> {
  const [plan, exclusions] = await Promise.all([loadPlan(week), loadExclusions()]);
  if (plan === "unreachable" || exclusions === "unreachable") return "unreachable";
  return { plan, exclusions, problem: plan.isChangeLost || exclusions.isChangeLost ? "choicesFailed" : undefined };
}

export async function loadRecipeIds(week: string): Promise<string[] | "unreachable"> {
  await saves.finished();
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
  return saves.save(isChosen ? weekRecipes().upsert(row, { ignoreDuplicates: true }) : weekRecipes().delete().match(row));
}

export interface WeekChange {
  readonly week: string;
  readonly added: readonly string[];
  readonly removed: readonly string[];
}

/** Waits for earlier choices, or one of them could arrive after this. Adds before it removes, so that a change that stops halfway loses nothing. */
async function askToChange({ week, added, removed }: WeekChange): Promise<{ error: unknown }> {
  const limit = timeLimit();
  await saves.finished();
  const answer = await weekRecipes().upsert(added.map((id) => ({ week, recipe_id: id })), { ignoreDuplicates: true }).abortSignal(limit);
  return answer.error || removed.length === 0 ? answer : weekRecipes().delete().eq("week", week).in("recipe_id", removed).abortSignal(limit);
}

export const saveWeek = (change: WeekChange): Promise<boolean> => saves.save(askToChange(change));
