import { clearWeek, loadDishes, loadRecipeIds, type Move, restoreWeek, type SavedDish, saveInTurn, weekRecipes } from "./week-recipes";

export type Moved = "saved" | "taken" | "failed";

/** The database has a rule for one dish a day, and one for the same dish twice in a week. */
const isTaken = "23505";

/** Tells a day or a week that is taken from everything else that can go wrong. */
async function saveIfFree(ask: (limit: AbortSignal) => PromiseLike<{ error: { code?: string } | null }>): Promise<Moved> {
  let code: string | undefined;
  const isSaved = await saveInTurn(async (limit) => {
    const { error } = await ask(limit);
    code = error?.code;
    return { error };
  });
  if (isSaved) return "saved";
  return code === isTaken ? "taken" : "failed";
}

/** Not moveDish, since the dish that somebody else has just put there would change to a day that has passed. */
export const moveToFreeDay = ({ week, recipeId, day, lunchboxes }: Move & { readonly lunchboxes: number | null }): Promise<Moved> =>
  saveIfFree((limit) => weekRecipes().update({ day, lunchboxes }).match({ week, recipe_id: recipeId }).select("recipe_id").abortSignal(limit).single());

async function addToWeek(week: string, { id, chosen }: SavedDish): Promise<Moved> {
  const added = await saveIfFree((limit) => weekRecipes().insert({ week, recipe_id: id, day: 1, lunchboxes: chosen ?? null }).abortSignal(limit));
  if (added !== "failed") return added;
  // Only the answer can have been lost.
  return (await loadRecipeIds(week)).includes(id) ? "saved" : added;
}

async function isCleared(dish: Parameters<typeof clearWeek>[0]): Promise<boolean> {
  const cleared = await clearWeek(dish);
  return cleared !== "unreachable" && cleared.isCleared;
}

interface NextWeekMove {
  readonly week: string;
  readonly next: string;
  readonly recipeId: string;
}

/** To the first free day. In both weeks for a moment, so that the dish is never lost. "both" when it could not be taken away from this one. */
export async function moveToNextWeek({ week, next, recipeId }: NextWeekMove): Promise<Exclude<Moved, "saved"> | "both" | { readonly undo: () => Promise<boolean> }> {
  const dishes = await loadDishes(week);
  const dish = dishes === "unreachable" ? undefined : dishes.find(({ id }) => id === recipeId);
  if (!dish) return "failed";
  const added = await addToWeek(next, dish);
  if (added !== "saved") return added;
  if (!(await isCleared({ week, recipeId }))) return "both";
  // Back to its day first, so that the dish is never lost.
  return { undo: async () => (await restoreWeek({ week, dishes: [dish] })) && isCleared({ week: next, recipeId }) };
}
