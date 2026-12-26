import { isQuick } from "./is-quick.ts";
import type { RecipeTag } from "./recipe-tags.ts";

export interface DishToPlace {
  readonly id: string;
  readonly minutes: number;
  readonly tags: readonly RecipeTag[];
}

/** 1 is Monday. */
const saturday = 6;
const isWeekend = (day: number) => day >= saturday;
const isWorkday = (day: number) => day < saturday;

/** Fish early since it does not keep, slow food on the weekend and quick food on the other days. When that is not possible, and for the other dishes, the first free day. */
export function layOutWeek(dishes: readonly DishToPlace[], freeDays: readonly number[]): ReadonlyMap<string, number> {
  const days = new Map<string, number>();
  const place = (belongs: (dish: DishToPlace) => boolean, fits: (day: number) => boolean = () => true) => {
    for (const dish of dishes) {
      if (days.has(dish.id) || !belongs(dish)) continue;
      const day = freeDays.find((free) => fits(free) && ![...days.values()].includes(free));
      if (day !== undefined) days.set(dish.id, day);
    }
  };
  place(({ tags }) => tags.includes("fisk"));
  place(({ tags }) => tags.includes("långkok"), isWeekend);
  place(isQuick, isWorkday);
  place(() => true);
  return days;
}
