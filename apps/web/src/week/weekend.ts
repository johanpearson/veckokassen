import { dishOnWeekend, type ShoppingItem } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Dishes } from "./week-days";
import { itemsFor } from "./week-items";
import type { WeekPlan } from "./week-plan";

type PricePlan = Pick<WeekPlan, "dearerWeekend" | "priceLevel">;

/** The choice stays saved when the price does not matter, but then it means nothing. */
export const hasDearerWeekend = ({ dearerWeekend, priceLevel }: PricePlan) => dearerWeekend && priceLevel !== "any";

/** The id of the dish that may cost more than the others. undefined when the household has not chosen that, or has no dish on Friday or Saturday. */
export const dearerDishIn = (plan: PricePlan, { recipeIds, dishes }: Dishes): string | undefined =>
  hasDearerWeekend(plan) ? dishOnWeekend(dishes.filter(({ id }) => recipeIds.includes(id)))?.id : undefined;

interface Dinners extends Dishes {
  readonly plan: WeekPlan;
  readonly recipes: readonly SavedRecipe[];
}

/** What that dish needs alone. Without lunch boxes, since the budget is for them too. */
export function dearerItemsIn({ plan, recipes, ...week }: Dinners): readonly ShoppingItem[] {
  const id = dearerDishIn(plan, week);
  return id ? itemsFor({ recipes, dishes: [{ id, isSuitable: false }], plan: { ...plan, lunchboxes: 0 } }).items : [];
}
