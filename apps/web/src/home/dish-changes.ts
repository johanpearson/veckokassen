import type { SavedRecipe } from "../recipes/saved-recipes";
import type { LatestChange } from "../design/latest-change";
import { clearWeek, type Move, moveDish, restoreWeek, saveChoice } from "../week/week-recipes";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import { keepDishes } from "./keep-dishes";
import { withMove } from "./with-move";

/** What to say when it is saved. */
export type Result = LatestChange | "undone" | "failed";

export interface Changing {
  readonly week: string;
  /** Does one change at a time, and says how it went. */
  readonly during: (work: () => Promise<Result>) => Promise<void>;
}

async function moveAndKeep(move: Move): Promise<boolean> {
  const isSaved = await moveDish(move);
  if (isSaved) keepDishes({ week: move.week, change: (dishes) => withMove(dishes, move) });
  return isSaved;
}

/** The changes of one dish, for the whole household. Shown when they are saved. */
export const dishChanges = ({ week, during }: Changing) => ({
  move: ({ id, day: before }: HomeDish, day: number) =>
    during(async () => {
      if (!(await moveAndKeep({ week, recipeId: id, day }))) return "failed";
      const undo = before ? () => void during(async () => ((await moveAndKeep({ week, recipeId: id, day: before })) ? "undone" : "failed")) : undefined;
      return { text: homeTexts.moved, undo };
    }),
  remove: ({ id }: HomeDish) =>
    during(async () => {
      const result = await clearWeek({ week, recipeId: id });
      if (result === "unreachable" || !result.isCleared) return "failed";
      keepDishes({ week, change: (dishes) => dishes.filter((dish) => dish.id !== id) });
      const undo = () => void during(async () => ((await restoreWeek({ week, dishes: result.dishes })) ? "undone" : "failed"));
      return { text: homeTexts.removed, undo };
    }),
  add: (recipe: SavedRecipe, day: number) =>
    during(async () => {
      if (!(await saveChoice({ week, recipeId: recipe.id, isChosen: true, day }))) return "failed";
      keepDishes({ week, change: (dishes) => [...dishes, { ...recipe, day }] });
      return { text: homeTexts.added };
    }),
});
