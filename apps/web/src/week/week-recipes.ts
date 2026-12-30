import { estimatedWares, type RecipeTag, rememberedWeeks } from "@veckokassen/domain";
import { pendingSaves } from "../account/pending-saves";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import { type LoadedExclusions, loadExclusions } from "../exclusions/exclusions";
import { loadAtHome } from "../shopping/at-home";
import type { Quantities } from "../shopping/checked-items";
import { type ListPrices, loadListPrices } from "../shopping/list-stores";
import { firstDayToPlan, weeksBefore } from "./iso-week";
import type { PlacedDish } from "./lay-out";
import { planLeft } from "./plan-left";
import type { WeekDish } from "./week-days";
import { isUsualChangeLost, loadPlan, type WeekPlan } from "./week-plan";

const saves = pendingSaves();

export const weekRecipes = () => supabase.from("week_recipes");

/** The prices are for every ware that can be priced. No stores when they could not be loaded. */
export interface LoadedWeek extends ListPrices {
  /** In the order of the days. */
  readonly recipeIds: readonly string[];
  /** The same recipes, for the lunch boxes. One that was added on this phone just now can be missing, see dishesIn. */
  readonly dishes: readonly WeekDish[];
  /** The first day that can still be planned, 1 is Monday. */
  readonly firstDay: number;
  /** What the household had in each of the four weeks before, the latest first. */
  readonly recentWeeks: readonly (readonly string[])[];
  /** For the days that are left, see planLeft. */
  readonly plan: WeekPlan;
  readonly exclusions: LoadedExclusions;
  /** What the household does not need to buy, as on the shopping list. */
  readonly atHome: Quantities;
  readonly problem?: "choicesFailed" | undefined;
}

/** The household's recipes and choices for the week. */
export async function loadWeek(week: string): Promise<LoadedWeek | "unreachable"> {
  const [chosen, atHome, prices] = await Promise.all([loadChosen(week), loadAtHome(week), loadListPrices(week, estimatedWares, { withSearched: true })]);
  if (chosen === "unreachable" || atHome === "unreachable") return "unreachable";
  // Without the prices the week still works, with our own estimates.
  return { ...chosen, atHome, ...(prices === "unreachable" ? { stores: [] } : prices) };
}

async function loadChosen(week: string): Promise<Omit<LoadedWeek, "atHome" | keyof ListPrices> | "unreachable"> {
  const [recipes, choices] = await Promise.all([loadRecipes([week, weeksBefore(week, rememberedWeeks.length)]), loadChoices(week)]);
  if (recipes === "unreachable" || choices === "unreachable") return "unreachable";
  const firstDay = firstDayToPlan({ week, today: new Date() });
  return { ...recipes, ...choices, plan: planLeft(choices.plan, { firstDay, dishes: recipes.dishes }), firstDay };
}

async function loadRecipes([week, before]: readonly [string, readonly string[]]): Promise<Pick<LoadedWeek, "recipeIds" | "dishes" | "recentWeeks"> | "unreachable"> {
  const [dishes, recentWeeks] = await Promise.all([loadDishes(week), loadRecentWeeks(before)]);
  return dishes === "unreachable" || recentWeeks === "unreachable" ? "unreachable" : { recipeIds: idsOf(dishes), dishes, recentWeeks };
}

/** What is chosen on Planera and Standardval. */
async function loadChoices(week: string): Promise<Pick<LoadedWeek, "plan" | "exclusions" | "problem"> | "unreachable"> {
  const [plan, exclusions] = await Promise.all([loadPlan(week), loadExclusions()]);
  if (plan === "unreachable" || exclusions === "unreachable") return "unreachable";
  return { plan, exclusions, problem: [plan.isChangeLost, isUsualChangeLost(), exclusions.isChangeLost].includes(true) ? "choicesFailed" : undefined };
}

interface DishRow {
  id: string;
  addedAt: string;
  lunchboxes: number | null;
  day: number | null;
  recipe: { tags: readonly RecipeTag[] | null };
}

/** As the database has it. */
export interface SavedDish extends WeekDish {
  readonly addedAt: string;
}

/** In the order of the days. Without tags nobody has said that it is a good lunch box, and the app never guesses that, see suggestedTags. */
export async function loadDishes(week: string): Promise<SavedDish[] | "unreachable"> {
  const asked = weekRecipes().select("id:recipe_id, addedAt:added_at, lunchboxes, day, recipe:recipes(tags)").eq("week", week).order("day").order("added_at").order("recipe_id");
  await saves.finished();
  const rows = await answerOf(asked.overrideTypes<DishRow[], { merge: false }>());
  return rows?.map(({ id, addedAt, lunchboxes, day, recipe }) => ({ id, addedAt, day, chosen: lunchboxes ?? undefined, isSuitable: recipe.tags?.includes("matlåda") ?? false })) ?? "unreachable";
}

async function loadRecentWeeks(weeks: readonly string[]): Promise<readonly (readonly string[])[] | "unreachable"> {
  await saves.finished();
  const rows = await answerOf(weekRecipes().select("id:recipe_id, week").in("week", weeks).overrideTypes<{ id: string; week: string }[], { merge: false }>());
  return rows ? weeks.map((week) => rows.filter((row) => row.week === week).map(({ id }) => id)) : "unreachable";
}

const idsOf = (dishes: readonly WeekDish[]) => dishes.map(({ id }) => id);

export async function loadRecipeIds(week: string): Promise<string[] | "unreachable"> {
  const dishes = await loadDishes(week);
  return dishes === "unreachable" ? dishes : idsOf(dishes);
}

export interface Choice {
  readonly week: string;
  readonly recipeId: string;
  readonly isChosen: boolean;
  /** The database gives the next free one if someone else has just taken it. */
  readonly day?: number | undefined;
}

export function saveChoice({ week, recipeId, isChosen, day }: Choice): Promise<boolean> {
  const row = { week, recipe_id: recipeId };
  return saveInTurn((limit) => (isChosen ? weekRecipes().upsert({ ...row, day }, { ignoreDuplicates: true }) : weekRecipes().delete().match(row)).abortSignal(limit));
}

export interface WeekChange {
  readonly week: string;
  /** New ones, and those that change days. */
  readonly placed: readonly PlacedDish[];
  readonly removed: readonly string[];
}

/** Waits for earlier choices, or one of them could arrive after this. */
export function saveInTurn(ask: (limit: AbortSignal) => PromiseLike<{ error: unknown }>): Promise<boolean> {
  const limit = timeLimit();
  return saves.save(saves.finished().then(() => ask(limit)));
}

/** All or nothing. */
export const saveWeek = (change: WeekChange): Promise<boolean> => saveInTurn((limit) => supabase.rpc("change_week", change).abortSignal(limit));

export interface Move {
  readonly week: string;
  readonly recipeId: string;
  readonly day: number;
}

/** A dish that is there already changes days with it. Not saved either when somebody has removed the recipe from the week. */
export const moveDish = ({ week, recipeId, day }: Move): Promise<boolean> =>
  saveInTurn(async (limit) => {
    const { data, error } = await supabase.rpc("move_dish", { week, recipe_id: recipeId, day }).abortSignal(limit);
    return { error: data === true ? null : (error ?? "gone") };
  });

interface DishesInWeek {
  readonly week: string;
  readonly dishes: readonly SavedDish[];
}

/** Only the given recipe, or all of them, also what someone else has just added. The dishes are those that were there, known even if it failed, since only the answer can have been lost. */
export async function clearWeek({ week, recipeId }: { readonly week: string; readonly recipeId?: string }): Promise<{ readonly isCleared: boolean; readonly dishes: readonly SavedDish[] } | "unreachable"> {
  const all = await loadDishes(week);
  if (all === "unreachable") return all;
  const dishes = recipeId ? all.filter(({ id }) => id === recipeId) : all;
  const isSaved = await saveWeek({ week, placed: [], removed: idsOf(dishes) });
  return { isCleared: isSaved || (await countInWeek({ week, dishes })) === 0, dishes };
}

/** Puts back what clearWeek returned, on the same days and with the same lunch boxes. All or nothing. */
export async function restoreWeek({ week, dishes }: DishesInWeek): Promise<boolean> {
  const rows = dishes.map(({ id, addedAt, day, chosen }) => ({ week, recipe_id: id, added_at: addedAt, day, lunchboxes: chosen ?? null }));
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
