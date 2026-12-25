import type { Eaters, Frequencies, StyleWishes } from "@veckokassen/domain";
import { oneAtATime } from "../account/in-turn";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

/** What the household has chosen for a week. */
export interface WeekPlan extends Eaters, Frequencies, StyleWishes {
  readonly dinners: number;
  readonly lunchboxes: number;
  /** "budget" is the sum below, "cheapest" is as cheap as possible, and with "any" the price does not matter. */
  readonly priceLevel: "budget" | "cheapest" | "any";
  /** In whole kronor for the week. Kept when something else than "budget" is chosen. */
  readonly budget: number;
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
const defaults: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, priceLevel: "any", budget: 900 };

const inTurn = oneAtATime();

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
