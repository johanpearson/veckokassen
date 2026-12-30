import { firstDayToPlan } from "../week/iso-week";
import { byPlace } from "./by-place";
import { itemsLeft } from "./items-left";
import { listRows } from "./list-rows";
import { isOnList } from "./on-list";
import { shownOwn } from "./own-item";
import { rowsToAsk } from "./rows-to-ask";
import { codesNow } from "./phone-codes";
import { marksNow, ownNow, type phoneList } from "./phone-list";

interface Asked {
  readonly week: string;
  readonly today: Date;
  /** undefined is Mat, which also has what the recipes need. */
  readonly listId?: string | undefined;
}

const nothing = { toBuy: [], atHome: [] };

/** The phone's own copy of the list, as it is today. */
export function shownList(saved: ReturnType<typeof phoneList>, { week, today, listId }: Asked) {
  const list = saved.lists[week];
  const { items = [], itemsFromDay } = list ?? {};
  const marks = marksNow(saved, week);
  const wholeWeek = byPlace({ items, earlier: [] }, marks).toBuy.map(({ item }) => item);
  const fromRecipes = byPlace(itemsLeft({ items, ...(itemsFromDay && { itemsFromDay }) }, firstDayToPlan({ week, today })), marks);
  const rows = listRows(listId ? nothing : fromRecipes, shownOwn(ownNow(saved).filter(isOnList(listId)), today));
  return { list, codes: codesNow(saved), wholeWeek, ...rows, toAsk: rowsToAsk(rows, { usual: list?.usuallyAtHome, asked: saved.askedAtHome?.[week] }) };
}
