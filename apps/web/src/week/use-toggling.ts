import type { RefObject } from "react";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { chosenDay } from "./day-to-fill";
import { dayFor } from "./lay-out";
import type { ShowAfterFailure, ShowWeek, WeekState } from "./use-week";
import { type Dishes, type WeekDish, withDishes } from "./week-days";
import { type LoadedWeek, saveChoice } from "./week-recipes";
import { withoutIds } from "./without-dishes";

interface Toggled {
  readonly dish: WeekDish;
  readonly isChosen: boolean;
}

/** Only the answer can have been lost. Then the choice is there after all. */
const afterFailure = (state: WeekState, loaded: LoadedWeek | "unreachable", { dish, isChosen }: Toggled): WeekState =>
  loaded !== "unreachable" && loaded.recipeIds.includes(dish.id) === isChosen ? loaded : state;

type LoadedState = Extract<WeekState, { readonly firstDay: number }>;

/** What is known about a dish that is there, so that it can come back. */
const known = ({ dishes }: Dishes, { id }: SavedRecipe): WeekDish => dishes.find((dish) => dish.id === id) ?? { id, isSuitable: false };

/** The recipe on a day of its own. */
function added(week: LoadedState & { readonly name: string }, recipe: SavedRecipe): WeekDish | "full" {
  const { day, isAsked } = dayFor(recipe, week, chosenDay(week.name));
  // Two people who choose the last one at the same time get one too many. The count says so, and the list lets them remove one.
  // Somebody who asks for a dish on an empty day wants more dinners than the household usually has.
  const isFull = !isAsked && week.recipeIds.length >= week.plan.dinners;
  return day && !isFull ? { id: recipe.id, day, isSuitable: false } : "full";
}

interface Toggling {
  readonly name: string;
  readonly current: WeekState;
  /** The recipes that cannot be changed again yet. */
  readonly saving: RefObject<Set<string>>;
  readonly show: ShowWeek;
  readonly showAfterFailure: ShowAfterFailure;
}

/** Puts a recipe in the week, or takes it away. Shows it at once, and takes it back if it was not saved. */
export function useToggling({ name, current, saving, show, showAfterFailure }: Toggling) {
  const make = async (toggled: Toggled) => {
    const { dish, isChosen } = toggled;
    const put = (isIn: boolean) => (week: Dishes) => (isIn ? withDishes(week, [dish]) : withoutIds(week, [dish.id]));
    show(put(isChosen));
    if (await saveChoice({ week: name, recipeId: dish.id, isChosen, day: dish.day ?? undefined })) return;
    show((week) => ({ ...put(!isChosen)(week), problem: "failed" }));
    await showAfterFailure((state, loaded) => afterFailure(state, loaded, toggled));
  };
  return (recipe: SavedRecipe) => {
    const { id } = recipe;
    if (!current.recipeIds || saving.current.has(id)) return;
    const isChosen = !current.recipeIds.includes(id);
    const dish = isChosen ? added({ ...current, name }, recipe) : known(current, recipe);
    if (dish === "full") return show(() => ({ problem: "full" }));
    saving.current.add(id);
    void make({ dish, isChosen }).finally(() => saving.current.delete(id));
  };
}
