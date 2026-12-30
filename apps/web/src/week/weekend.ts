import { dishOnWeekend } from "@veckokassen/domain";
import type { Dishes } from "./week-days";
import type { WeekPlan } from "./week-plan";

type PricePlan = Pick<WeekPlan, "dearerWeekend" | "priceLevel">;

/** The choice stays saved when the price does not matter, but then it means nothing. */
export const hasDearerWeekend = ({ dearerWeekend, priceLevel }: PricePlan) => dearerWeekend && priceLevel !== "any";

/** The id of the dish that may cost more than the others. undefined when the household has not chosen that, or has no dish on Friday or Saturday. */
export const dearerDishIn = (plan: PricePlan, { recipeIds, dishes }: Dishes): string | undefined =>
  hasDearerWeekend(plan) ? dishOnWeekend(dishes.filter(({ id }) => recipeIds.includes(id)))?.id : undefined;
