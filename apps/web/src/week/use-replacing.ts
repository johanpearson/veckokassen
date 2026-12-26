import { type RefObject, useRef } from "react";
import type { ShowAfterFailure, ShowWeek, WeekState } from "./use-week";
import type { PlacedDish } from "./lay-out";
import { dayOf, type Dishes, withDishes } from "./week-days";
import { type LoadedWeek, saveWeek, type WeekChange } from "./week-recipes";
import { withoutIds } from "./without-dishes";

/** From the dishes that are in the week to the given ones. */
function replacing({ recipeIds, dishes }: Dishes, wanted: readonly PlacedDish[]): Omit<WeekChange, "week"> {
  return {
    placed: wanted.filter(({ id, day }) => !recipeIds.includes(id) || dayOf(dishes, id) !== day),
    removed: recipeIds.filter((id) => !wanted.some((dish) => dish.id === id)),
  };
}

/** What is known about a dish from an earlier time in the week does not count when it is added again. */
function afterChange(before: Dishes, { placed, removed }: Omit<WeekChange, "week">): Dishes {
  const known = before.dishes.filter(({ id }) => before.recipeIds.includes(id));
  return withDishes(withoutIds(before, removed), placed.map(({ id, day }) => ({ isSuitable: false, ...known.find((dish) => dish.id === id), id, day })));
}

/** Shows what is there now. The change can have been made after all. */
function afterFailedReplacing(loaded: LoadedWeek, wanted: readonly string[]): WeekState {
  return String(loaded.recipeIds) === String(wanted) ? loaded : { ...loaded, problem: "failed" };
}

interface Replacing {
  readonly name: string;
  readonly current: WeekState;
  /** The recipes that cannot be changed again yet. */
  readonly saving: RefObject<Set<string>>;
  readonly show: ShowWeek;
  readonly showAfterFailure: ShowAfterFailure;
}

/** Changes the whole week. Shows it at once, and takes it back if it was not saved. */
export function useReplacing({ name, current: before, saving, show, showAfterFailure }: Replacing) {
  const isReplacing = useRef(false);
  const replace = async (current: Dishes, change: Omit<WeekChange, "week">, onFailure: () => void) => {
    isReplacing.current = true;
    const after = afterChange(current, change);
    const changing = [...after.recipeIds, ...change.removed];
    for (const id of changing) saving.current.add(id);
    show(() => after);
    const isSaved = await saveWeek({ week: name, ...change });
    for (const id of changing) saving.current.delete(id);
    isReplacing.current = false;
    if (isSaved) return;
    show(() => ({ recipeIds: current.recipeIds, dishes: current.dishes, problem: "failed" }));
    onFailure();
    await showAfterFailure((shown, loaded) => (loaded === "unreachable" ? shown : afterFailedReplacing(loaded, after.recipeIds)));
  };
  /** false when the week is not loaded, or is being changed already. */
  return (dishes: readonly PlacedDish[], onFailure = () => {}): boolean => {
    if (!before.recipeIds || isReplacing.current) return false;
    const change = replacing(before, dishes);
    if (change.placed.length + change.removed.length > 0) void replace(before, change, onFailure);
    return true;
  };
}
