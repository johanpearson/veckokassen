import type { Eaters } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";

/** What the household has chosen for a week. */
export interface WeekPlan extends Eaters {
  readonly dinners: number;
}

export interface LoadedPlan extends WeekPlan {
  /** Nobody has changed anything for this week, so the choices are from an earlier one. */
  readonly isFromEarlierWeek: boolean;
}

/** For what the household has never chosen. */
const defaults: WeekPlan = { adults: 2, children: [], dinners: 7 };

let last: Promise<unknown> = Promise.resolve();
/** One thing at a time, or an older answer or change could arrive after a newer one. */
function inTurn<T>(ask: () => PromiseLike<{ data: T }>): Promise<T | undefined> {
  const answer = last.then(async () => (navigator.onLine ? (await orAfter(15, undefined, ask()))?.data : undefined));
  last = answer.catch(() => {});
  return answer;
}

// Stopped when we give up, or it could arrive after a later change.
const timeLimit = () => AbortSignal.timeout(15_000);

/** A week without choices of its own has the latest ones before it. */
export async function loadPlan(week: string): Promise<LoadedPlan | "unreachable"> {
  const found = await inTurn(() =>
    supabase.from("week_plans").select("week, preferences").lte("week", week).order("week", { ascending: false }).limit(1).abortSignal(timeLimit())
      .overrideTypes<{ week: string; preferences: Partial<WeekPlan> }[], { merge: false }>(),
  );
  if (!found) return "unreachable";
  const [latest] = found;
  return { ...defaults, ...latest?.preferences, isFromEarlierWeek: latest !== undefined && latest.week !== week };
}

/** Leaves the other choices as they are. Returns all of them, or undefined when the change was not saved. */
export async function savePlan(week: string, change: Partial<WeekPlan>): Promise<WeekPlan | undefined> {
  const saved = await inTurn<Partial<WeekPlan> | null>(() => supabase.rpc("change_week_plan", { week, change }).abortSignal(timeLimit()));
  return saved ? { ...defaults, ...saved } : undefined;
}
