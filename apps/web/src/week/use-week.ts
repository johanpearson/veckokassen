import type { EasedChoice } from "@veckokassen/domain";
import { useCallback, useEffect, useRef, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { easingChoices } from "./ease-choices";
import { type Choice, type LoadedWeek, loadWeek, saveChoice } from "./week-recipes";
import { useReplacing } from "./use-replacing";
import type { weekTexts } from "./week.texts";

export type WeekState =
  /** Not loaded yet. */
  | { readonly recipeIds?: undefined; readonly lastWeekIds?: undefined; readonly plan?: undefined; readonly exclusions?: undefined; readonly problem?: "unreachable" }
  | (Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions"> & { readonly problem?: keyof typeof weekTexts.problems | undefined });

export type Week = WeekState & {
  /** "2026-W53" */
  readonly name: string;
  readonly toggle: (recipe: SavedRecipe) => void;
  /** Changes the whole week to these recipes. false when it cannot be changed now. */
  readonly replaceWith: (recipeIds: readonly string[], onFailure?: () => void) => boolean;
  /** false when they were not all saved. */
  readonly ease: (eased: readonly EasedChoice[]) => Promise<boolean>;
};

/** A chosen recipe gets the given place, or the last one. */
function withChoice(ids: readonly string[], { recipeId, isChosen }: Choice, place = ids.length): readonly string[] {
  const others = ids.filter((id) => id !== recipeId);
  return isChosen ? others.toSpliced(place, 0, recipeId) : others;
}

const afterLoading = (state: WeekState, loaded: LoadedWeek | "unreachable"): WeekState =>
  loaded === "unreachable" ? { ...state, problem: loaded } : loaded;

/** Only the answer can have been lost. Then the choice is there after all. */
const afterFailure = (state: WeekState, loaded: LoadedWeek | "unreachable", { recipeId, isChosen }: Choice): WeekState =>
  loaded !== "unreachable" && loaded.recipeIds.includes(recipeId) === isChosen ? loaded : state;

function useWeekState() {
  const [state, setState] = useState<WeekState>({});
  const changes = useRef(0);

  const show = (change: (ids: readonly string[], exclusions: LoadedWeek["exclusions"]) => Pick<WeekState, "problem"> & Partial<Omit<LoadedWeek, "problem">>) => {
    changes.current += 1;
    setState((current) => (current.recipeIds ? { ...current, problem: undefined, ...change(current.recipeIds, current.exclusions) } : current));
  };
  /** For an answer that takes a while. It is already old when something has changed since the question. */
  const unlessChanged = useCallback(() => {
    const before = changes.current;
    return (change: (current: WeekState) => WeekState) => {
      if (before === changes.current) setState(change);
    };
  }, []);
  return { state, show, unlessChanged };
}

/** The household's week. It is loaded again when the shown screen changes and when the app comes back, since someone else can have changed it. */
export function useWeek(name: string, shownScreen: string | undefined): Week {
  const { state, show, unlessChanged } = useWeekState();
  const saving = useRef(new Set<string>());

  useEffect(() => {
    let isShown = true;
    const load = async () => {
      const showLoaded = unlessChanged();
      const loaded = await loadWeek(name);
      if (isShown) showLoaded((current) => afterLoading(current, loaded));
    };
    const stop = whenShown(() => void load());
    return () => {
      isShown = false;
      stop();
    };
  }, [name, shownScreen, unlessChanged]);

  const showAfterFailure = async (next: (current: WeekState, loaded: LoadedWeek | "unreachable") => WeekState) => {
    const showLoaded = unlessChanged();
    const loaded = await loadWeek(name);
    showLoaded((current) => next(current, loaded));
  };

  /** Shows the choice at once, and takes it back if it was not saved. */
  const make = async (choice: Choice, place: number) => {
    show((ids) => ({ recipeIds: withChoice(ids, choice) }));
    if (await saveChoice(choice)) return;
    show((ids) => ({ recipeIds: withChoice(ids, { ...choice, isChosen: !choice.isChosen }, place), problem: "failed" }));
    await showAfterFailure((current, loaded) => afterFailure(current, loaded, choice));
  };

  const toggle = ({ id }: SavedRecipe) => {
    const { recipeIds, plan } = state;
    if (!recipeIds || saving.current.has(id)) return;
    const place = recipeIds.indexOf(id);
    // Two people who choose the last one at the same time get one too many. The count says so, and the list lets them remove one.
    if (place < 0 && recipeIds.length >= plan.dinners) return show((ids) => ({ recipeIds: ids, problem: "full" }));
    saving.current.add(id);
    void make({ week: name, recipeId: id, isChosen: place < 0 }, place).finally(() => saving.current.delete(id));
  };

  const replaceWith = useReplacing({ name, recipeIds: state.recipeIds, saving, show, showAfterFailure });
  const ease = easingChoices({ name, show });
  return { ...state, name, toggle, replaceWith, ease };
}
