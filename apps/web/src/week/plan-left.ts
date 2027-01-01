import { forDaysLeft } from "@veckokassen/domain";
import type { WeekDish } from "./week-days";

interface WeekLeft {
  /** The first day that can still be planned, 1 is Monday. */
  readonly firstDay: number;
  readonly dishes: readonly Pick<WeekDish, "day">[];
}

/** The most dinners that the week can have, with the dishes on days that have passed. */
export const mostDinners = ({ firstDay, dishes }: WeekLeft) => dishes.filter(({ day }) => day && day < firstDay).length + 8 - firstDay;

/** The choices when only the days that are left count, and the dishes on those that have passed. */
export const planLeft = <Plan extends Parameters<typeof forDaysLeft>[0]>(plan: Plan, week: WeekLeft): Plan => forDaysLeft(plan, mostDinners(week));
