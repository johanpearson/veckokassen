import { dishesToUseUp, layOutWeek, type StyleWishes, toUseUp } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import { hasSlowWeekend } from "./slow-weekend";
import { type Dishes, dayOf } from "./week-days";
import type { WeekPlan } from "./week-plan";

/** What a change of the week needs. */
export interface PlacedDish {
  readonly id: string;
  readonly day: number | undefined;
}

interface WeekToFill extends Dishes {
  /** The first day that can still be planned, 1 is Monday. */
  readonly firstDay: number;
}

/** Those that can be planned and have no dish. */
export function freeDays({ firstDay, dishes, recipeIds }: WeekToFill): readonly number[] {
  const taken = recipeIds.map((id) => dayOf(dishes, id));
  return Array.from({ length: 8 - firstDay }, (_, index) => firstDay + index).filter((day) => !taken.includes(day));
}

interface Wishes {
  readonly dearerDish?: string | undefined;
  readonly plan?: Pick<WeekPlan, "useUp"> & StyleWishes;
}

/** The recipes on the free days of the week. The dearer one is on the weekend, slow food is on Saturday if it is for the weekend, and the first one for each ware that is to be used up comes early. */
export function laidOut(recipes: readonly SavedRecipe[], week: WeekToFill, { dearerDish, plan }: Wishes = {}): readonly PlacedDish[] {
  const placed = layOutWeek(recipes.map((recipe) => ({ id: recipe.id, minutes: recipe.minutes, tags: tagsOf(recipe) })), freeDays(week), { weekendDish: dearerDish, early: dishesToUseUp(recipes, toUseUp(plan?.useUp ?? []).useUp), isSlowFirst: plan && hasSlowWeekend(plan) });
  return recipes.map(({ id }) => ({ id, day: placed.get(id) }));
}

/** For one more recipe. The asked day if it is free, or else the one that suits the recipe. undefined in a full week. */
export function dayFor(recipe: SavedRecipe, week: WeekToFill, asked: number | undefined): { readonly day: number | undefined; readonly isAsked: boolean } {
  const isAsked = asked !== undefined && freeDays(week).includes(asked);
  return { day: isAsked ? asked : laidOut([recipe], week)[0]?.day, isAsked };
}
