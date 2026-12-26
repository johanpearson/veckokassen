import type { DishOnPhone, FetchedList } from "../shopping/phone-list";

export interface HomeDish extends DishOnPhone {
  /** 1 is Monday. null when the week has more dishes than days. */
  readonly day: number | null;
}

/** A list from before the dishes had days fills them from Monday. */
export const dishesOf = ({ dishes = [] }: Pick<FetchedList, "dishes">): readonly HomeDish[] =>
  dishes.map((dish, index) => ({ ...dish, day: dish.day === undefined ? (index < 7 ? index + 1 : null) : dish.day }));
