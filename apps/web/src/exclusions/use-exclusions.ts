import type { Exclusions } from "@veckokassen/domain";
import { useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { type ExclusionChange, forgetLostChanges, type LoadedExclusions, loadExclusions, saveExclusion } from "./exclusions";
import type { exclusionsTexts } from "./exclusions.texts";

interface ExclusionsState {
  /** What the database has. */
  readonly saved?: Exclusions;
  /** On their way to the database. */
  readonly changes: readonly ExclusionChange[];
  readonly problem?: keyof typeof exclusionsTexts.problems | undefined;
}

const withOrWithout = <T>(names: readonly T[], { name, isExcluded }: { readonly name: T; readonly isExcluded: boolean }) => {
  const others = names.filter((other) => other !== name);
  return isExcluded ? [...others, name] : others;
};

const withChange = ({ allergies, dislikes }: Exclusions, { ware, isExcluded }: ExclusionChange): Exclusions =>
  ware.kind === "allergy"
    ? { allergies: withOrWithout(allergies, { name: ware.name, isExcluded }), dislikes }
    : { allergies, dislikes: withOrWithout(dislikes, { name: ware.name, isExcluded }) };

const nothingYet: ExclusionsState = { changes: [] };

const afterLoading = (state: ExclusionsState, loaded: LoadedExclusions | "unreachable"): ExclusionsState =>
  loaded === "unreachable" ? { ...state, problem: loaded } : { ...state, saved: loaded, problem: loaded.isChangeLost ? "failed" : undefined };

const afterSaving = ({ saved, changes, problem }: ExclusionsState, change: ExclusionChange, isSaved: boolean): ExclusionsState => ({
  ...(saved && { saved: isSaved ? withChange(saved, change) : saved }),
  changes: changes.filter((other) => other !== change),
  problem: isSaved ? problem : "failed",
});

export interface ExclusionChoices {
  /** undefined until they are loaded. */
  readonly exclusions: Exclusions | undefined;
  readonly problem: ExclusionsState["problem"];
  readonly change: (next: ExclusionChange) => void;
}

/** What the household leaves out. A change shows at once, and is gone again if it was not saved. */
export function useExclusions(): ExclusionChoices {
  const [state, setState] = useState(nothingYet);

  useEffect(() => {
    let isOpen = true;
    const load = async () => {
      const loaded = await loadExclusions();
      if (!isOpen) return;
      setState((current) => afterLoading(current, loaded));
      // The person reads about it now, so the other screens need not say it again.
      if (loaded !== "unreachable") forgetLostChanges();
    };
    const stop = whenShown(() => void load());
    return () => {
      isOpen = false;
      stop();
    };
  }, []);

  const change = (next: ExclusionChange) => {
    setState((current) => ({ ...current, changes: [...current.changes, next], problem: undefined }));
    void saveExclusion(next).then((isSaved) => setState((current) => afterSaving(current, next, isSaved)));
  };
  return { exclusions: state.saved && state.changes.reduce(withChange, state.saved), problem: state.problem, change };
}
