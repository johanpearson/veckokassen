import { forDaysLeft } from "@veckokassen/domain";
import type { WeekDish } from "./week-days";

interface WeekLeft {
  /** The first day that can still be planned, 1 is Monday. */
  readonly firstDay: number;
  readonly dishes: readonly WeekDish[];
}

/** The choices when only the days that are left count, and the dishes on those that have passed. */
export const planLeft = <Plan extends Parameters<typeof forDaysLeft>[0]>(plan: Plan, { firstDay, dishes }: WeekLeft): Plan =>
  forDaysLeft(plan, dishes.filter(({ day }) => day && day < firstDay).length + 8 - firstDay);
