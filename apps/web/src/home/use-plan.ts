import { useEffect, useState } from "react";
import { type LoadedPlan, loadPlan, savePlan, type WeekPlan } from "../week/week-plan";
import type { homeTexts } from "./home.texts";

type Change = Partial<WeekPlan>;

interface PlanState {
  /** What the database has. */
  readonly saved?: LoadedPlan;
  /** On their way to the database. */
  readonly changes: readonly Change[];
  readonly problem?: keyof typeof homeTexts.problems | undefined;
}

const nothingYet: PlanState = { changes: [] };

const withChanges = ({ saved, changes }: PlanState): LoadedPlan | undefined => saved && changes.reduce<LoadedPlan>((plan, change) => ({ ...plan, ...change }), saved);

const afterLoading = (state: PlanState, loaded: LoadedPlan | "unreachable"): PlanState =>
  loaded === "unreachable" ? { ...state, problem: loaded } : { ...state, saved: loaded, problem: loaded.isChangeLost ? "failed" : undefined };

const afterSaving = ({ saved, changes, problem }: PlanState, change: Change, answer: WeekPlan | undefined): PlanState => ({
  ...(saved && { saved: { ...saved, ...answer } }),
  changes: changes.filter((other) => other !== change),
  problem: answer ? problem : "failed",
});

export interface PlanChoices {
  /** undefined until it is loaded. */
  readonly plan: LoadedPlan | undefined;
  readonly problem: PlanState["problem"];
  readonly change: (part: Change) => void;
}

/** The choices for a week. A change shows at once, and is gone again if it was not saved. */
export function usePlan(week: string): PlanChoices {
  const [weeks, setWeeks] = useState<Readonly<Record<string, PlanState>>>({});
  const update = (next: (state: PlanState) => PlanState) => setWeeks((all) => ({ ...all, [week]: next(all[week] ?? nothingYet) }));

  useEffect(() => {
    const load = () => {
      if (document.hidden) return;
      void loadPlan(week).then((loaded) => setWeeks((all) => ({ ...all, [week]: afterLoading(all[week] ?? nothingYet, loaded) })));
    };
    load();
    // Someone else can have changed the choices while the app was in the background.
    document.addEventListener("visibilitychange", load);
    return () => document.removeEventListener("visibilitychange", load);
  }, [week]);

  const change = (part: Change) => {
    update((state) => ({ ...state, changes: [...state.changes, part], problem: undefined }));
    void savePlan({ week, change: part }).then((answer) => update((state) => afterSaving(state, part, answer)));
  };

  const state = weeks[week] ?? nothingYet;
  return { plan: withChanges(state), problem: state.problem, change };
}
