import { lunchboxesIn } from "@veckokassen/domain";
import { phoneList } from "../shopping/phone-list";
import { moveToFreeDay, moveToNextWeek } from "../week/move-forward";
import type { Move } from "../week/week-recipes";
import type { Changing, Result } from "./dish-changes";
import { dishesOf, type HomeDish } from "./home-dishes";
import { keepDishes } from "./keep-dishes";
import { lunchboxDishes } from "./lunchbox-dishes";
import { yesterdayTexts } from "./yesterday.texts";

/** The lunch boxes are shared out in the order of the days. The dish keeps those it has, or the amounts of the others would change, and what is bought would no longer be ticked. */
function lunchboxesNow(week: string, { id, lunchboxes }: HomeDish): number | null {
  const { lunchboxes: wanted = 0, dishes } = phoneList().lists[week] ?? {};
  if (lunchboxes !== undefined || wanted === 0) return lunchboxes ?? null;
  return lunchboxesIn(wanted, lunchboxDishes(dishesOf({ dishes }))).inDish.get(id) ?? 0;
}

/** done is what to say when it is saved. */
async function placeOnFreeDay(move: Parameters<typeof moveToFreeDay>[0], done: Result): Promise<Result> {
  const { week, recipeId, day, lunchboxes } = move;
  const moved = await moveToFreeDay(move);
  if (moved === "taken") return { text: yesterdayTexts.dayIsTaken };
  if (moved === "failed") return moved;
  keepDishes({ week, change: (dishes) => dishes.map((dish) => (dish.id === recipeId ? { ...dish, day, lunchboxes: lunchboxes ?? undefined } : dish)) });
  return done;
}

async function placeInNextWeek({ week, during }: Changing, { recipeId, next }: Pick<Move, "recipeId"> & { readonly next: string }): Promise<Result> {
  const moved = await moveToNextWeek({ week, next, recipeId });
  if (moved === "failed") return moved;
  if (moved === "taken") return { text: yesterdayTexts.isInNextWeek };
  if (moved === "both") return { text: yesterdayTexts.isInBothWeeks };
  keepDishes({ week, change: (dishes) => dishes.filter(({ id }) => id !== recipeId) });
  return { text: yesterdayTexts.movedToNextWeek, undo: () => void during(async () => ((await moved.undo()) ? "undone" : "failed")) };
}

/** What can be done with a dinner that was not made. Never moves another dish. */
export const yesterdayChanges = ({ week, during }: Changing) => ({
  moveToFree: (dish: HomeDish, day: number) => {
    const { id: recipeId, day: before, lunchboxes = null } = dish;
    const undo = before ? () => void during(() => placeOnFreeDay({ week, recipeId, day: before, lunchboxes }, "undone")) : undefined;
    return during(() => placeOnFreeDay({ week, recipeId, day, lunchboxes: lunchboxesNow(week, dish) }, { text: yesterdayTexts.moved, undo }));
  },
  moveToNext: ({ id: recipeId }: HomeDish, next: string) => during(() => placeInNextWeek({ week, during }, { recipeId, next })),
});
