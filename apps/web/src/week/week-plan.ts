import type { Eaters } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";

/** What the household has chosen for a week. */
export interface WeekPlan extends Eaters {
  readonly dinners: number;
}

export interface LoadedPlan extends WeekPlan {
  /** Nobody had changed anything for this week when it was loaded, so the choices are from an earlier one. */
  readonly isFromEarlierWeek: boolean;
  /** The latest change on this phone was not saved. The person can have left the screen before that was known. */
  readonly isChangeLost: boolean;
}

interface PlanChange {
  readonly week: string;
  readonly change: Partial<WeekPlan>;
}

/** For what the household has never chosen. */
const defaults: WeekPlan = { adults: 2, children: [], dinners: 7 };

let last: Promise<unknown> = Promise.resolve();
/** One thing at a time, or an older answer or change could arrive after a newer one. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const result = last.then(work);
  last = result.catch(() => {});
  return result;
}

/** undefined when the database refused, or did not answer in time. */
const answerOf = async <T>(asked: PromiseLike<{ data: T }>): Promise<T | undefined> => (navigator.onLine ? (await orAfter(15, undefined, asked))?.data : undefined);

// Stopped when we give up, or it could arrive after a later change.
const timeLimit = () => AbortSignal.timeout(15_000);

/** The weeks whose latest change was not saved. */
const lost = new Set<string>();

async function askForPlan(week: string): Promise<LoadedPlan | "unreachable"> {
  const asked = supabase.from("week_plans").select("week, preferences").lte("week", week).order("week", { ascending: false }).limit(1).abortSignal(timeLimit());
  const found = await answerOf(asked.overrideTypes<{ week: string; preferences: Partial<WeekPlan> }[], { merge: false }>());
  if (!found) return "unreachable";
  const [latest] = found;
  return { ...defaults, ...latest?.preferences, isFromEarlierWeek: latest !== undefined && latest.week !== week, isChangeLost: lost.has(week) };
}

/** Only the answer can have been lost. Then the change is there after all. */
async function planWith({ week, change }: PlanChange): Promise<WeekPlan | undefined> {
  const plan = await askForPlan(week);
  return plan !== "unreachable" && JSON.stringify({ ...plan, ...change }) === JSON.stringify(plan) ? plan : undefined;
}

/** A week without choices of its own has the latest ones before it. */
export const loadPlan = (week: string) => inTurn(() => askForPlan(week));

/** Leaves the other choices as they are. Returns all of them, or undefined when the change was not saved. */
export const savePlan = ({ week, change }: PlanChange): Promise<WeekPlan | undefined> =>
  inTurn(async () => {
    const saved = await answerOf<Partial<WeekPlan> | null>(supabase.rpc("change_week_plan", { week, change }).abortSignal(timeLimit()));
    const plan = saved ? { ...defaults, ...saved } : await planWith({ week, change });
    if (plan) lost.delete(week);
    else lost.add(week);
    return plan;
  });
