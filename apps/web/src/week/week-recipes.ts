import { estimatedWares, type LunchboxDish, type RecipeTag } from "@veckokassen/domain";
import { pendingSaves } from "../account/pending-saves";
import { orAfter, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import { type LoadedExclusions, loadExclusions } from "../exclusions/exclusions";
import { loadAtHome } from "../shopping/at-home";
import type { Quantities } from "../shopping/checked-items";
import { type ListStore, loadListStores } from "../shopping/list-stores";
import { weekBefore } from "./iso-week";
import { loadPlan, type WeekPlan } from "./week-plan";

const saves = pendingSaves();

const weekRecipes = () => supabase.from("week_recipes");

export interface LoadedWeek {
  /** In the order they were chosen. */
  readonly recipeIds: readonly string[];
  /** The same recipes, for the lunch boxes. One that was added on this phone just now can be missing, see dishesIn. */
  readonly dishes: readonly LunchboxDish[];
  /** What the household had the week before. */
  readonly lastWeekIds: readonly string[];
  readonly plan: WeekPlan;
  readonly exclusions: LoadedExclusions;
  /** What the household does not need to buy, as on the shopping list. */
  readonly atHome: Quantities;
  /** Those that the household compares, with their prices for every ware that can be priced. */
  readonly stores: readonly ListStore[];
  readonly problem?: "choicesFailed" | undefined;
}

/** The household's recipes and choices for the week. */
export async function loadWeek(week: string): Promise<LoadedWeek | "unreachable"> {
  const [chosen, atHome, stores] = await Promise.all([loadChosen(week), loadAtHome(week), loadListStores(week, estimatedWares)]);
  if (chosen === "unreachable" || atHome === "unreachable") return "unreachable";
  // Without the prices the week still works, with our own estimates.
  return { ...chosen, atHome, stores: stores === "unreachable" ? [] : stores };
}

async function loadChosen(week: string): Promise<Omit<LoadedWeek, "atHome" | "stores"> | "unreachable"> {
  const [recipes, choices] = await Promise.all([loadBothWeeks([week, weekBefore(week)]), loadChoices(week)]);
  return recipes === "unreachable" || choices === "unreachable" ? "unreachable" : { ...recipes, ...choices };
}

async function loadBothWeeks([week, before]: readonly [string, string]): Promise<Pick<LoadedWeek, "recipeIds" | "dishes" | "lastWeekIds"> | "unreachable"> {
  const [dishes, lastWeekIds] = await Promise.all([loadDishes(week), loadRecipeIds(before)]);
  return dishes === "unreachable" || lastWeekIds === "unreachable" ? "unreachable" : { recipeIds: idsOf(dishes), dishes, lastWeekIds };
}

/** What is chosen on the start screen. */
async function loadChoices(week: string): Promise<Pick<LoadedWeek, "plan" | "exclusions" | "problem"> | "unreachable"> {
  const [plan, exclusions] = await Promise.all([loadPlan(week), loadExclusions()]);
  if (plan === "unreachable" || exclusions === "unreachable") return "unreachable";
  return { plan, exclusions, problem: plan.isChangeLost || exclusions.isChangeLost ? "choicesFailed" : undefined };
}

interface DishRow {
  id: string;
  lunchboxes: number | null;
  recipe: { tags: readonly RecipeTag[] | null };
}

/** In the order they were chosen. Without tags nobody has said that it is a good lunch box, and the app never guesses that, see suggestedTags. */
export async function loadDishes(week: string): Promise<LunchboxDish[] | "unreachable"> {
  await saves.finished();
  if (!navigator.onLine) return "unreachable";
  const asked = weekRecipes().select("id:recipe_id, lunchboxes, recipe:recipes(tags)").eq("week", week).order("added_at").order("recipe_id");
  const result = await orAfter(15, undefined, asked.overrideTypes<DishRow[], { merge: false }>());
  return result?.data?.map(({ id, lunchboxes, recipe }) => ({ id, chosen: lunchboxes ?? undefined, isSuitable: recipe.tags?.includes("matlåda") ?? false })) ?? "unreachable";
}

const idsOf = (dishes: readonly LunchboxDish[]) => dishes.map(({ id }) => id);

export async function loadRecipeIds(week: string): Promise<string[] | "unreachable"> {
  const dishes = await loadDishes(week);
  return dishes === "unreachable" ? dishes : idsOf(dishes);
}

export interface Choice {
  readonly week: string;
  readonly recipeId: string;
  readonly isChosen: boolean;
}

export function saveChoice({ week, recipeId, isChosen }: Choice): Promise<boolean> {
  const row = { week, recipe_id: recipeId };
  return saveInTurn((limit) => (isChosen ? weekRecipes().upsert(row, { ignoreDuplicates: true }) : weekRecipes().delete().match(row)).abortSignal(limit));
}

export interface WeekChange {
  readonly week: string;
  readonly added: readonly string[];
  readonly removed: readonly string[];
}

/** Waits for earlier choices, or one of them could arrive after this. */
function saveInTurn(ask: (limit: AbortSignal) => PromiseLike<{ error: unknown }>): Promise<boolean> {
  const limit = timeLimit();
  return saves.save(saves.finished().then(() => ask(limit)));
}

/** Adds before it removes, so that a change that stops halfway loses nothing. */
async function askToChange({ week, added, removed }: WeekChange, limit: AbortSignal): Promise<{ error: unknown }> {
  const answer = await weekRecipes().upsert(added.map((id) => ({ week, recipe_id: id })), { ignoreDuplicates: true }).abortSignal(limit);
  return answer.error || removed.length === 0 ? answer : weekRecipes().delete().eq("week", week).in("recipe_id", removed).abortSignal(limit);
}

export const saveWeek = (change: WeekChange): Promise<boolean> => saveInTurn((limit) => askToChange(change, limit));

export interface LunchboxChoice {
  readonly week: string;
  readonly recipeId: string;
  readonly lunchboxes: number;
}

/** Not saved either when somebody has removed the recipe from the week. */
export const saveLunchboxes = ({ week, recipeId, lunchboxes }: LunchboxChoice): Promise<boolean> =>
  saveInTurn((limit) => weekRecipes().update({ lunchboxes }).match({ week, recipe_id: recipeId }).select("recipe_id").abortSignal(limit).single());
