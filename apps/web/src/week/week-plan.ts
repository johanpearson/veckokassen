import type { Eaters, Frequencies, PriceLevel, StyleWishes } from "@veckokassen/domain";
import { oneAtATime } from "../account/in-turn";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import type { WeekDish } from "./week-days";

/** What the household has chosen for a week. */
export interface WeekPlan extends Eaters, Frequencies, StyleWishes {
  readonly dinners: number;
  readonly lunchboxes: number;
  /** "budget" is the sum below. */
  readonly priceLevel: PriceLevel;
  /** In whole kronor for the week. Kept when something else than "budget" is chosen. */
  readonly budget: number;
  /** One dish on the weekend may cost more, see weekend.ts. */
  readonly dearerWeekend: boolean;
  /** Wares from writtenToUseUp, some with an amount. Never among the usual choices. */
  readonly useUp: readonly string[];
}

export interface LoadedPlan extends WeekPlan {
  /** The household's usual choices. A week that nobody has changed has the same. */
  readonly usual: WeekPlan;
  /** The latest change on this phone was not saved. The person can have left the screen before that was known. */
  readonly isChangeLost: boolean;
  /** Those on days that have passed count as dinners, see planLeft. */
  readonly dishes: readonly Pick<WeekDish, "day">[];
}

/** In place of a week, for the household's usual choices. */
export const usualWeek = "usual";

interface PlanChange {
  /** Or usualWeek. */
  readonly week: string;
  readonly change: Partial<WeekPlan>;
}

/** For what the household has never chosen. */
const defaults: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, atLeast: [], snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 900, dearerWeekend: false, useUp: [] };

const inTurn = oneAtATime();

/** The weeks whose latest change was not saved. */
const lost = new Set<string>();

async function askForPlan(week: string): Promise<LoadedPlan | "unreachable"> {
  const asked = supabase.from("households").select("defaults, week_plans(preferences), dishes:week_recipes(day)").eq("week_plans.week", week).eq("dishes.week", week).abortSignal(timeLimit()).single();
  const found = await answerOf(asked.overrideTypes<{ defaults: Partial<WeekPlan>; week_plans: { preferences: Partial<WeekPlan> }[]; dishes: LoadedPlan["dishes"] }, { merge: false }>());
  if (!found) return "unreachable";
  // Only a week that somebody has changed has choices of its own.
  const [own] = found.week_plans;
  return { ...defaults, ...(own?.preferences ?? found.defaults), usual: { ...defaults, ...found.defaults }, isChangeLost: lost.has(week), dishes: found.dishes };
}

/** Only the answer can have been lost. Then the change is there after all. */
async function planWith({ week, change }: PlanChange): Promise<WeekPlan | undefined> {
  const plan = await askForPlan(week);
  return plan !== "unreachable" && JSON.stringify({ ...plan, ...change }) === JSON.stringify(plan) ? plan : undefined;
}

/** Then a week can lack what the person has just chosen for every week. */
export const isUsualChangeLost = () => lost.has(usualWeek);

/** A week without choices of its own has the usual ones. */
export const loadPlan = (week: string) => inTurn(() => askForPlan(week));

/** Leaves the other choices as they are. Returns all of them, or undefined when the change was not saved. */
export const savePlan = ({ week, change }: PlanChange): Promise<WeekPlan | undefined> =>
  inTurn(async () => {
    const asked = week === usualWeek ? supabase.rpc("change_usual_plan", { change }) : supabase.rpc("change_week_plan", { week, change });
    const saved = await answerOf<Partial<WeekPlan> | null>(asked.abortSignal(timeLimit()));
    const plan = saved ? { ...defaults, ...saved } : await planWith({ week, change });
    if (plan) lost.delete(week);
    else lost.add(week);
    return plan;
  });
