import { type FetchedList, keepList, phoneList } from "../shopping/phone-list";
import { dishesOf, type HomeDish } from "./home-dishes";

interface Kept extends Partial<Pick<FetchedList, "items" | "itemsFromDay">> {
  readonly week: string;
  readonly change: (dishes: readonly HomeDish[]) => readonly HomeDish[];
}

/** Shows a change of the week at once in the phone's own copy. The rest comes when it has been fetched. */
export function keepDishes({ week, change, ...items }: Kept) {
  const saved = phoneList().lists[week];
  if (saved) keepList(week, { ...saved, ...items, isBeforeDishes: true, dishes: change(dishesOf(saved)) });
}
