import { useState } from "react";
import type { WeekState } from "./use-week";
import { clearWeek, type LoadedWeek, restoreWeek, type SavedDish } from "./week-recipes";
import { withoutDishes } from "./without-dishes";

type Dishes = Pick<LoadedWeek, "recipeIds" | "dishes">;
/** Hem has only this of the week. */
export type ShowDishes = (change: (current: Dishes) => Pick<WeekState, "problem"> & Partial<Dishes>) => void;

export interface Clearing {
  /** Waits for the database. */
  readonly isBusy: boolean;
  /** It can be undone, if the week is empty. */
  readonly isCleared: boolean;
  readonly clear: () => Promise<void>;
  readonly undo: () => Promise<void>;
}

/** A second press can find the week empty, and must not lose what the first one took away. */
const toUndo = (dishes: readonly SavedDish[]) => (before: readonly SavedDish[] = []) => (dishes.length > 0 ? dishes : before);

/** Empties the week for the whole household, and puts everything back. Shown when it is saved, so that nobody believes that a week is gone when it is not. */
export function useClearing({ name, show }: { readonly name: string; readonly show: ShowDishes }): Clearing {
  const [cleared, setCleared] = useState<readonly SavedDish[]>();
  const [isBusy, setIsBusy] = useState(false);

  /** The work returns false when it was not saved. */
  const during = async (work: () => Promise<boolean>) => {
    if (isBusy) return;
    setIsBusy(true);
    if (!(await work())) show(() => ({ problem: "failed" }));
    setIsBusy(false);
  };
  const clear = () =>
    during(async () => {
      const result = await clearWeek(name);
      if (result === "unreachable") return false;
      const { isCleared, dishes } = result;
      // Also after a failure. If the week turns out to be empty when the network is back, it can still be undone.
      setCleared(toUndo(dishes));
      if (!isCleared) return false;
      // Something can have been chosen meanwhile.
      show(({ recipeIds }) => ({ recipeIds: recipeIds.filter((id) => !dishes.some((dish) => dish.id === id)) }));
      return true;
    });
  const undo = () =>
    during(async () => {
      if (!cleared || !(await restoreWeek({ week: name, dishes: cleared }))) return false;
      setCleared(undefined);
      const ids = cleared.map(({ id }) => id);
      show(({ recipeIds, dishes }) => ({ recipeIds: [...new Set([...ids, ...recipeIds])], dishes: [...withoutDishes(dishes, ids), ...cleared] }));
      return true;
    });
  return { isBusy, isCleared: cleared !== undefined, clear, undo };
}
