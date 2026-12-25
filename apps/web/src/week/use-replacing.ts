import { type RefObject, useRef } from "react";
import type { WeekState } from "./use-week";
import { type LoadedWeek, saveWeek, type WeekChange } from "./week-recipes";

/** From the recipes that are in the week to the given ones. */
function replacing(before: readonly string[], recipeIds: readonly string[]): { readonly change: Omit<WeekChange, "week">; readonly after: readonly string[] } {
  // Those that are added together get the same time, and then the database gives them by id.
  const added = recipeIds.filter((id) => !before.includes(id)).toSorted();
  const removed = before.filter((id) => !recipeIds.includes(id));
  return { change: { added, removed }, after: [...before.filter((id) => recipeIds.includes(id)), ...added] };
}

/** Shows what is there now. The change can have been made after all, or only a part of it. */
function afterFailedReplacing(loaded: LoadedWeek, wanted: readonly string[]): WeekState {
  return String(loaded.recipeIds) === String(wanted) ? loaded : { ...loaded, problem: "failed" };
}

interface Replacing {
  readonly name: string;
  readonly recipeIds: readonly string[] | undefined;
  /** The recipes that cannot be changed again yet. */
  readonly saving: RefObject<Set<string>>;
  readonly show: (change: () => { readonly recipeIds: readonly string[]; readonly problem?: "failed" }) => void;
  readonly showAfterFailure: (next: (current: WeekState, loaded: LoadedWeek | "unreachable") => WeekState) => Promise<void>;
}

/** Changes the whole week. Shows it at once, and takes it back if it was not saved. */
export function useReplacing({ name, recipeIds: before, saving, show, showAfterFailure }: Replacing) {
  const isReplacing = useRef(false);
  const replace = async (change: WeekChange, after: readonly string[], onFailure: () => void) => {
    isReplacing.current = true;
    const changing = [...after, ...change.removed];
    for (const id of changing) saving.current.add(id);
    show(() => ({ recipeIds: after }));
    const isSaved = await saveWeek(change);
    for (const id of changing) saving.current.delete(id);
    isReplacing.current = false;
    if (isSaved) return;
    show(() => ({ recipeIds: before ?? [], problem: "failed" }));
    onFailure();
    await showAfterFailure((current, loaded) => (loaded === "unreachable" ? current : afterFailedReplacing(loaded, after)));
  };
  /** false when the week is not loaded, or is being changed already. */
  return (recipeIds: readonly string[], onFailure = () => {}): boolean => {
    if (!before || isReplacing.current) return false;
    const { change, after } = replacing(before, recipeIds);
    if (change.added.length + change.removed.length > 0) void replace({ week: name, ...change }, after, onFailure);
    return true;
  };
}
