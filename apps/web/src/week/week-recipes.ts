import { estimatedWares, type LunchboxDish, type RecipeTag, rememberedWeeks } from "@veckokassen/domain";
import { pendingSaves } from "../account/pending-saves";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import { type LoadedExclusions, loadExclusions } from "../exclusions/exclusions";
import { loadAtHome } from "../shopping/at-home";
import type { Quantities } from "../shopping/checked-items";
import { type ListStore, loadListStores } from "../shopping/list-stores";
import { weeksBefore } from "./iso-week";
import { loadPlan, type WeekPlan } from "./week-plan";

const saves = pendingSaves();

const weekRecipes = () => supabase.from("week_recipes");

export interface LoadedWeek {
  /** In the order they were chosen. */
  readonly recipeIds: readonly string[];
  /** The same recipes, for the lunch boxes. One that was added on this phone just now can be missing, see dishesIn. */
  readonly dishes: readonly LunchboxDish[];
  /** What the household had in each of the four weeks before, the latest first. */
  readonly recentWeeks: readonly (readonly string[])[];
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
  const [chosen, atHome, stores] = await Promise.all([loadChosen(week), loadAtHome(week), loadListStores(week, estimatedWares, { withSearched: true })]);
  if (chosen === "unreachable" || atHome === "unreachable") return "unreachable";
  // Without the prices the week still works, with our own estimates.
  return { ...chosen, atHome, stores: stores === "unreachable" ? [] : stores };
}

async function loadChosen(week: string): Promise<Omit<LoadedWeek, "atHome" | "stores"> | "unreachable"> {
  const [recipes, choices] = await Promise.all([loadRecipes([week, weeksBefore(week, rememberedWeeks.length)]), loadChoices(week)]);
  return recipes === "unreachable" || choices === "unreachable" ? "unreachable" : { ...recipes, ...choices };
}

async function loadRecipes([week, before]: readonly [string, readonly string[]]): Promise<Pick<LoadedWeek, "recipeIds" | "dishes" | "recentWeeks"> | "unreachable"> {
  const [dishes, recentWeeks] = await Promise.all([loadDishes(week), loadRecentWeeks(before)]);
  return dishes === "unreachable" || recentWeeks === "unreachable" ? "unreachable" : { recipeIds: idsOf(dishes), dishes, recentWeeks };
}

/** What is chosen on the start screen. */
async function loadChoices(week: string): Promise<Pick<LoadedWeek, "plan" | "exclusions" | "problem"> | "unreachable"> {
  const [plan, exclusions] = await Promise.all([loadPlan(week), loadExclusions()]);
  if (plan === "unreachable" || exclusions === "unreachable") return "unreachable";
  return { plan, exclusions, problem: plan.isChangeLost || exclusions.isChangeLost ? "choicesFailed" : undefined };
}

interface DishRow {
  id: string;
  addedAt: string;
  lunchboxes: number | null;
  recipe: { tags: readonly RecipeTag[] | null };
}

/** As the database has it. */
export interface SavedDish extends LunchboxDish {
  readonly addedAt: string;
}

/** In the order they were chosen. Without tags nobody has said that it is a good lunch box, and the app never guesses that, see suggestedTags. */
export async function loadDishes(week: string): Promise<SavedDish[] | "unreachable"> {
  const asked = weekRecipes().select("id:recipe_id, addedAt:added_at, lunchboxes, recipe:recipes(tags)").eq("week", week).order("added_at").order("recipe_id");
  await saves.finished();
  const rows = await answerOf(asked.overrideTypes<DishRow[], { merge: false }>());
  return rows?.map(({ id, addedAt, lunchboxes, recipe }) => ({ id, addedAt, chosen: lunchboxes ?? undefined, isSuitable: recipe.tags?.includes("matlåda") ?? false })) ?? "unreachable";
}

async function loadRecentWeeks(weeks: readonly string[]): Promise<readonly (readonly string[])[] | "unreachable"> {
  await saves.finished();
  const rows = await answerOf(weekRecipes().select("id:recipe_id, week").in("week", weeks).overrideTypes<{ id: string; week: string }[], { merge: false }>());
  return rows ? weeks.map((week) => rows.filter((row) => row.week === week).map(({ id }) => id)) : "unreachable";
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

interface DishesInWeek {
  readonly week: string;
  readonly dishes: readonly SavedDish[];
}

/** Also what someone else has just added. The dishes are those that were there, known even if it failed, since only the answer can have been lost. */
export async function clearWeek(week: string): Promise<{ readonly isCleared: boolean; readonly dishes: readonly SavedDish[] } | "unreachable"> {
  const dishes = await loadDishes(week);
  if (dishes === "unreachable") return dishes;
  const isSaved = await saveWeek({ week, added: [], removed: idsOf(dishes) });
  return { isCleared: isSaved || (await countInWeek({ week, dishes })) === 0, dishes };
}

/** Puts back what clearWeek returned, on the same days and with the same lunch boxes. All or nothing. */
export async function restoreWeek({ week, dishes }: DishesInWeek): Promise<boolean> {
  const rows = dishes.map(({ id, addedAt, chosen }) => ({ week, recipe_id: id, added_at: addedAt, lunchboxes: chosen ?? null }));
  const isSaved = await saveInTurn((limit) => weekRecipes().upsert(rows, { ignoreDuplicates: true }).abortSignal(limit));
  return isSaved || (await countInWeek({ week, dishes })) === dishes.length;
}

/** How many of them the week has now. */
async function countInWeek({ week, dishes }: DishesInWeek): Promise<number | undefined> {
  const ids = await loadRecipeIds(week);
  return ids === "unreachable" ? undefined : dishes.filter(({ id }) => ids.includes(id)).length;
}

export interface LunchboxChoice {
  readonly week: string;
  readonly recipeId: string;
  readonly lunchboxes: number;
}

/** Not saved either when somebody has removed the recipe from the week. */
export const saveLunchboxes = ({ week, recipeId, lunchboxes }: LunchboxChoice): Promise<boolean> =>
  saveInTurn((limit) => weekRecipes().update({ lunchboxes }).match({ week, recipe_id: recipeId }).select("recipe_id").abortSignal(limit).single());
