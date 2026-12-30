import { orAfter, supabase } from "../account/supabase";
import type { BoughtItem } from "./bought-item";
import { sendChange } from "./send-change";

const checkedItems = () => supabase.from("checked_items");

/** The quantity that each item had when it was marked. */
export type Quantities = Readonly<Record<string, string>>;

/** What the household has said about the week's items. An item is only in one of them. */
export interface Marks {
  readonly checked: Quantities;
  /** Phones can have lists from before it existed. */
  readonly atHome?: Quantities;
  /** Taken off the list without being bought. Phones can have lists from before it existed. */
  readonly removed?: Quantities;
}

export interface Mark {
  readonly week: string;
  readonly item: string;
  /** undefined takes the mark away. */
  readonly quantity?: string | undefined;
  /** Already at home, instead of in the basket. */
  readonly isAtHome?: boolean;
  /** Off the list for the week, instead of in the basket. */
  readonly isRemoved?: boolean;
  /** For the history, when it is in the basket. */
  readonly purchase?: BoughtItem | undefined;
}

interface Row extends Pick<Mark, "isAtHome" | "isRemoved"> {
  item: string;
  quantity: string;
}
const quantitiesIn = (rows: readonly Row[]): Quantities => Object.fromEntries(rows.map(({ item, quantity }) => [item, quantity]));

export function placeOf({ isAtHome, isRemoved }: Pick<Mark, "isAtHome" | "isRemoved">): keyof Marks {
  if (isRemoved) return "removed";
  return isAtHome ? "atHome" : "checked";
}

export async function loadMarks(week: string): Promise<Marks | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  // The list tries again by itself. The client's own tries would keep a new change waiting for 7 seconds.
  const asked = checkedItems().select("item, quantity, isAtHome:at_home, isRemoved:is_removed").eq("week", week).retry(false);
  const result = await orAfter(15, undefined, asked.overrideTypes<Row[], { merge: false }>());
  if (!result?.data) return "unreachable";
  const rowsIn = (place: ReturnType<typeof placeOf>) => quantitiesIn(result.data.filter((row) => placeOf(row) === place));
  return { checked: rowsIn("checked"), atHome: rowsIn("atHome"), removed: rowsIn("removed") };
}

// shortcut: about 14 weeks, raise it if a ware that is on the list more seldom than that should count.
const latestMarks = 500;

/** The latest that the household has said, in any week. undefined when it cannot be fetched soon, since the list waits for it. */
export async function loadHistory() {
  const asked = checkedItems().select("item, week, isAtHome:at_home").order("week", { ascending: false }).limit(latestMarks).retry(false);
  const result = await orAfter(3, undefined, asked.overrideTypes<{ item: string; week: string; isAtHome: boolean }[], { merge: false }>());
  return result?.data ?? undefined;
}

export const saveMark = ({ week, item, quantity, isAtHome = false, isRemoved = false, purchase }: Mark) =>
  sendChange(() => (quantity === undefined ? checkedItems().delete().match({ week, item }) : checkedItems().upsert({ week, item, quantity, at_home: isAtHome, is_removed: isRemoved, purchase: purchase ?? null })));
