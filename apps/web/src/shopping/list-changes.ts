import type { CodeChange } from "./barcodes";
import { type ListRow, newRow, type Place } from "./list-rows";
import type { PriceSource } from "./list-stores";
import { newOwnItem } from "./new-own-item";
import { dayOf, type OwnItem } from "./own-item";
import { type BoughtItem, boughtNow } from "./bought-item";
import { addWaitingCode } from "./phone-codes";
import { addWaiting, addWaitingList, addWaitingOwn, keepAsked } from "./phone-list";
import type { ListChange } from "./own-list";
import { shoppingTexts } from "./shopping.texts";

/** Off the list is not bought. Then the recipes' part of the row is off it for the week. */
export type NewPlace = Place | "removed";

function moveOwn(item: OwnItem, place: NewPlace, purchase: BoughtItem | undefined) {
  const marked = place === "list" ? { place: null, markedOn: null } : place !== "removed" && { place, markedOn: dayOf(new Date()) };
  addWaitingOwn({ id: item.id, item: marked ? { ...item, ...marked } : undefined, purchase });
}

interface Asked {
  readonly week: string;
  /** What is written goes here. undefined is Mat. */
  readonly listId: string | undefined;
}

/** Shown at once, and sent when there is a network. */
export function listChanges({ week, listId }: Asked, send: () => void) {
  /** The store is the one whose prices are shown. */
  const move = (row: ListRow, place: NewPlace, store: PriceSource) => {
    const { recipe, own } = row;
    // shortcut: Ångra saves the day and price of the undo, and a row for both that is ticked again on a later day loses the household's part. Remember the first tick if the sums ever look wrong.
    const purchase = place === "basket" ? boughtNow(row, store) : undefined;
    if (recipe) addWaiting({ week, item: recipe.name, ...(place !== "list" && { quantity: shoppingTexts.quantity(recipe), isAtHome: place === "home", isRemoved: place === "removed", purchase }) });
    // One press is one purchase, also when the row is from both the recipes and the household.
    for (const [index, item] of own.entries()) moveOwn(item, place, recipe || index > 0 ? undefined : purchase);
    send();
  };
  const add = (text: string) => {
    addWaitingOwn(newOwnItem(text, listId));
    send();
  };
  /** Of a ware that is not on the list. Nothing is saved until it is moved to the basket. */
  const rowFor = (text: string) => newRow(newOwnItem(text, listId).item);
  /** What the household says that a barcode is. */
  const remember = (change: CodeChange) => {
    addWaitingCode(change);
    send();
  };
  const changeList = (change: ListChange) => {
    addWaitingList(change);
    send();
  };
  return { move, keepAsked: (rows: readonly ListRow[]) => keepAsked(week, rows.map(({ item }) => item.name)), add, rowFor, remember, changeList };
}
