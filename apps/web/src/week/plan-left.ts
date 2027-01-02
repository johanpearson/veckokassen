import { forDaysLeft } from "@veckokassen/domain";
import type { WeekDish } from "./week-days";

interface WeekLeft {
  /** The first day that can still be planned, 1 is Monday. */
  readonly firstDay: number;
  readonly dishes: readonly Pick<WeekDish, "day">[];
}

const passedIn = ({ firstDay, dishes }: WeekLeft) => dishes.filter(({ day }) => day && day < firstDay).length;

/** The most dinners that the week can have, with the dishes on days that have passed. */
export const mostDinners = (week: WeekLeft) => passedIn(week) + 8 - week.firstDay;

/** Whether a dinner is for Saturday or Sunday: one is there already, or the days that are left get theirs in order. */
export const plansWeekend = (dinners: number, week: WeekLeft) => week.dishes.some(({ day }) => day && day >= 6 && day >= week.firstDay) || (dinners > passedIn(week) && dinners >= mostDinners(week) - 1);

/** The choices when only the days that are left count, and the dishes on those that have passed. */
export const planLeft = <Plan extends Parameters<typeof forDaysLeft>[0]>(plan: Plan, week: WeekLeft): Plan => forDaysLeft(plan, mostDinners(week));
