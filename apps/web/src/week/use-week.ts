import { useEffect, useRef, useState } from "react";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { type Choice, loadWeek, saveChoice } from "./week-recipes";
import type { weekTexts } from "./week.texts";

// shortcut: always seven dinners, until the household can choose how many in #48.
export const dinners = 7;

interface WeekState {
  /** Not known until the week is loaded. */
  readonly recipeIds?: readonly string[];
  readonly problem?: keyof typeof weekTexts.problems | undefined;
}

export interface Week extends WeekState {
  /** "2026-W53" */
  readonly name: string;
  readonly toggle: (recipe: SavedRecipe) => void;
}

/** Does nothing when the choice is already made. */
function withChoice(ids: readonly string[], { recipeId, isChosen }: Choice): readonly string[] {
  if (ids.includes(recipeId) === isChosen) return ids;
  return isChosen ? [...ids, recipeId] : ids.filter((id) => id !== recipeId);
}

const afterLoading = (state: WeekState, loaded: Awaited<ReturnType<typeof loadWeek>>): WeekState =>
  loaded === "unreachable" ? { ...state, problem: loaded } : { recipeIds: loaded };

/** The household's week. It is loaded again when the shown screen changes, since someone else can have changed it. */
export function useWeek(name: string, shownScreen: string | undefined): Week {
  const [state, setState] = useState<WeekState>({});
  const saving = useRef(new Set<string>());
  const changes = useRef(0);

  useEffect(() => {
    let isShown = true;
    const before = changes.current;
    void loadWeek(name).then((loaded) => {
      // An answer from before a change is already old.
      if (!isShown || before !== changes.current) return;
      setState((current) => afterLoading(current, loaded));
    });
    return () => void (isShown = false);
  }, [name, shownScreen]);

  const show = (choice: Choice, change: Pick<WeekState, "problem">) => {
    changes.current += 1;
    setState((current) => ({ ...current, ...change, recipeIds: withChoice(current.recipeIds ?? [], choice) }));
  };

  /** Shows the choice at once, and takes it back if it was not saved. */
  const make = async (choice: Choice) => {
    saving.current.add(choice.recipeId);
    show(choice, { problem: undefined });
    const isSaved = await saveChoice(choice);
    saving.current.delete(choice.recipeId);
    // Also when it was saved, since the week can have been loaded in between.
    if (isSaved) show(choice, {});
    else show({ ...choice, isChosen: !choice.isChosen }, { problem: "failed" });
  };

  const toggle = ({ id }: SavedRecipe) => {
    const { recipeIds } = state;
    if (!recipeIds || saving.current.has(id)) return;
    const isChosen = !recipeIds.includes(id);
    if (isChosen && recipeIds.length >= dinners) setState({ recipeIds, problem: "full" });
    else void make({ week: name, recipeId: id, isChosen });
  };

  return { ...state, name, toggle };
}
