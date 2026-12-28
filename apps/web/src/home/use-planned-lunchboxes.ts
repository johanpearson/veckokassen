import { useRef, useState } from "react";
import { type FetchedList, phoneList } from "../shopping/phone-list";
import type { Outcome } from "../shopping/sync-list";
import { type LunchboxChoice, saveLunchboxes } from "../week/week-recipes";
import { dishesOf } from "./home-dishes";
import { keepDishes } from "./keep-dishes";

type Refresh = () => Promise<Outcome>;
interface PlannedLunchboxesOnHome {
  readonly name: string;
  readonly list: FetchedList | undefined;
  readonly refresh: Refresh;
}
/** What was pressed for a dish, until the list has been fetched with it. */
type Pressed = ReadonlyMap<string, number | "failed">;

const without = (pressed: Pressed, gone: (id: string, press: number | "failed") => boolean): Pressed => new Map([...pressed].filter(([id, press]) => !gone(id, press)));

/** Fetches the list after a choice. false when the choice is not in it. */
async function isInList({ week, recipeId, lunchboxes }: LunchboxChoice, { isSaved, refresh }: { readonly isSaved: boolean; readonly refresh: Refresh }): Promise<boolean> {
  const isFetched = (await refresh()) !== "unreachable";
  if (isSaved && !isFetched) keepDishes({ week, change: (dishes) => dishes.map((dish) => (dish.id === recipeId ? { ...dish, lunchboxes } : dish)) });
  // Only the answer can have been lost. Then the choice is there after all.
  return isSaved || phoneList().lists[week]?.dishes?.find(({ id }) => id === recipeId)?.lunchboxes === lunchboxes;
}

/** Shows a choice at once, and takes it back if it was not saved. After quick presses only the last one counts. */
export function usePlannedLunchboxes({ name: week, list, refresh }: PlannedLunchboxesOnHome) {
  const [pressed, setPressed] = useState<Pressed>(new Map());
  const last = useRef(new Map<string, LunchboxChoice>());

  const choose = async ({ recipeId: id, lunchboxes }: Omit<LunchboxChoice, "week">) => {
    const choice = { week, recipeId: id, lunchboxes };
    last.current.set(id, choice);
    const show = (change: (before: Pressed) => Pressed) => last.current.get(id) === choice && setPressed(change);
    show((before) => new Map([...without(before, (_, press) => press === "failed"), [id, lunchboxes]]));
    const isSaved = await saveLunchboxes(choice);
    if (!isSaved) show((before) => new Map([...before, [id, "failed"]]));
    if (await isInList(choice, { isSaved, refresh })) show((before) => without(before, (other) => other === id));
  };

  const dishes = dishesOf(list ?? {}).map((dish) => {
    const press = pressed.get(dish.id);
    return typeof press === "number" ? { ...dish, lunchboxes: press } : dish;
  });
  return { wanted: list?.lunchboxes ?? 0, dishes, hasFailed: [...pressed.values()].includes("failed"), choose };
}
