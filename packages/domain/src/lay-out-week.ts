import { isQuick } from "./is-quick.ts";
import type { RecipeTag } from "./recipe-tags.ts";

export interface DishToPlace {
  readonly id: string;
  readonly minutes: number;
  readonly tags: readonly RecipeTag[];
}

/** 1 is Monday. */
const [friday, saturday] = [5, 6];
const isWeekend = (day: number) => day >= saturday;
const isWorkday = (day: number) => day < saturday;

/** The dish on Saturday, or on Friday when the week has none on Saturday. */
export const dishOnWeekend = <Dish extends { readonly day?: number | null | undefined }>(dishes: readonly Dish[]): Dish | undefined =>
  dishes.find(({ day }) => day === saturday) ?? dishes.find(({ day }) => day === friday);

/** First what is to be used up. Then fish early since it does not keep, slow food on the weekend and quick food on the other days. When that is not possible, and for the other dishes, the first free day. */
function laidOut(dishes: readonly DishToPlace[], freeDays: readonly number[], early: readonly string[]): Map<string, number> {
  const days = new Map<string, number>();
  const place = (belongs: (dish: DishToPlace) => boolean, fits: (day: number) => boolean = () => true) => {
    for (const dish of dishes) {
      if (days.has(dish.id) || !belongs(dish)) continue;
      const day = freeDays.find((free) => fits(free) && ![...days.values()].includes(free));
      if (day !== undefined) days.set(dish.id, day);
    }
  };
  place(({ id }) => early.includes(id));
  place(({ tags }) => tags.includes("fisk"));
  place(({ tags }) => tags.includes("långkok"), isWeekend);
  place(isQuick, isWorkday);
  place(() => true);
  return days;
}

interface Wishes {
  readonly weekendDish?: string | undefined;
  /** The ids of those that should not wait, see dishesToUseUp. */
  readonly early?: readonly string[];
}

/** The given dish goes on the weekend, see dishOnWeekend. The others go around it. */
export function layOutWeek(dishes: readonly DishToPlace[], freeDays: readonly number[], { weekendDish, early = [] }: Wishes = {}): ReadonlyMap<string, number> {
  const usual = laidOut(dishes, freeDays, early);
  const day = weekendDish && dishOnWeekend([...usual.values()].map((each) => ({ day: each })))?.day;
  if (!day) return usual;
  const others = laidOut(dishes.filter(({ id }) => id !== weekendDish), freeDays.filter((free) => free !== day), early);
  return others.set(weekendDish, day);
}
