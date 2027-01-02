import { isWeekend } from "./lay-out-week.ts";
import type { StyleWishes } from "./style-wish.ts";

/** How many dishes of slow food the week should have, when both quick and slow food are chosen. Nothing is both, so then it is one on the weekend and quick food on the other days. undefined when only one of them is chosen, since then it is for the whole week. */
export const slowDishesIn = (wishes: StyleWishes, days: readonly number[]): 0 | 1 | undefined => (wishes.snabb && wishes.långkok ? (days.some(isWeekend) ? 1 : 0) : undefined);
