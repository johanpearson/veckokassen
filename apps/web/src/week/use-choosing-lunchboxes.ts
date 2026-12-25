import type { LunchboxDish } from "@veckokassen/domain";
import { type RefObject, useRef } from "react";
import type { ShowAfterFailure, ShowWeek } from "./use-week";
import { type LoadedWeek, type LunchboxChoice, saveLunchboxes } from "./week-recipes";

type ChosenDish = Pick<LunchboxDish, "id" | "chosen">;

const chosenIn = (dishes: readonly LunchboxDish[], { id }: ChosenDish) => dishes.find((dish) => dish.id === id)?.chosen;

const withChosen = (dishes: readonly LunchboxDish[], { id, chosen }: ChosenDish): readonly LunchboxDish[] =>
  dishes.some((dish) => dish.id === id) ? dishes.map((dish) => (dish.id === id ? { ...dish, chosen } : dish)) : [...dishes, { id, chosen, isSuitable: false }];

interface Choosing {
  readonly name: string;
  /** What is shown now. */
  readonly dishes: readonly LunchboxDish[] | undefined;
  readonly show: ShowWeek;
  readonly showAfterFailure: ShowAfterFailure;
}

/** The presses for a dish that the database has not answered yet. */
interface Presses {
  waiting: number;
  /** What the database has. */
  saved: number | undefined;
}

function pressesFor(all: RefObject<Map<string, Presses>>, { id, chosen }: ChosenDish): Presses {
  const presses = all.current.get(id) ?? { waiting: 0, saved: chosen };
  all.current.set(id, presses);
  return presses;
}

/** Shows the choice at once, and takes it back if it was not saved. After quick presses only the last answer counts. */
export function useChoosingLunchboxes({ name, dishes: before = [], show, showAfterFailure }: Choosing) {
  const all = useRef(new Map<string, Presses>());
  return async ({ recipeId: id, lunchboxes: chosen }: Omit<LunchboxChoice, "week">) => {
    const presses = pressesFor(all, { id, chosen: chosenIn(before, { id }) });
    presses.waiting += 1;
    show(({ dishes }) => ({ dishes: withChosen(dishes, { id, chosen }) }));
    const isSaved = await saveLunchboxes({ week: name, recipeId: id, lunchboxes: chosen });
    if (isSaved) presses.saved = chosen;
    presses.waiting -= 1;
    if (presses.waiting > 0) return;
    all.current.delete(id);
    if (isSaved) return;
    show(({ dishes }) => ({ dishes: withChosen(dishes, { id, chosen: presses.saved }), problem: "failed" }));
    // Only the answer can have been lost. Then the choice is there after all.
    const isThere = (loaded: LoadedWeek) => chosenIn(loaded.dishes, { id }) === chosen;
    await showAfterFailure((current, loaded) => (loaded === "unreachable" ? current : { ...loaded, ...(!isThere(loaded) && { problem: "failed" }) }));
  };
}
