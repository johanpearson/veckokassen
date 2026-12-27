import { firstDayToPlan } from "../week/iso-week";
import { byPlace } from "./by-place";
import { itemsLeft } from "./items-left";
import { listRows } from "./list-rows";
import { shownOwn } from "./own-item";
import { marksNow, ownNow, type phoneList } from "./phone-list";

interface Asked {
  readonly week: string;
  readonly today: Date;
}

/** The phone's own copy of the list, as it is today. */
export function shownList(saved: ReturnType<typeof phoneList>, { week, today }: Asked) {
  const list = saved.lists[week];
  const { items = [], itemsFromDay } = list ?? {};
  const marks = marksNow(saved, week);
  const wholeWeek = byPlace({ items, earlier: [] }, marks).toBuy.map(({ item }) => item);
  const fromRecipes = byPlace(itemsLeft({ items, ...(itemsFromDay && { itemsFromDay }) }, firstDayToPlan({ week, today })), marks);
  return { list, wholeWeek, ...listRows(fromRecipes, shownOwn(ownNow(saved), today)) };
}
