import type { ListRow, Place } from "./list-rows";
import type { ListStore } from "./list-stores";
import { dayOf, type OwnItem } from "./own-item";
import { addWaiting, addWaitingOwn } from "./phone-list";
import { type BoughtItem, boughtNow } from "./bought-item";
import { shoppingTexts } from "./shopping.texts";

/** Off the list is not bought. Then the recipes' part of the row is off it for the week. */
export type NewPlace = Place | "removed";

function moveOwn(item: OwnItem, place: NewPlace, purchase: BoughtItem | undefined) {
  const marked = place === "list" ? { place: null, markedOn: null } : place !== "removed" && { place, markedOn: dayOf(new Date()) };
  addWaitingOwn({ id: item.id, item: marked ? { ...item, ...marked } : undefined, purchase });
}

/** Shown at once, and sent when there is a network. */
export function listChanges(week: string, send: () => void) {
  /** The store is the one whose prices are shown. */
  const move = (row: ListRow, place: NewPlace, store: ListStore | undefined) => {
    const { recipe, own } = row;
    // shortcut: Ångra saves the day and price of the undo, and a row for both that is ticked again on a later day loses the household's part. Remember the first tick if the sums ever look wrong.
    const purchase = place === "basket" ? boughtNow(row, store) : undefined;
    if (recipe) addWaiting({ week, item: recipe.name, ...(place !== "list" && { quantity: shoppingTexts.quantity(recipe), isAtHome: place === "home", isRemoved: place === "removed", purchase }) });
    // One press is one purchase, also when the row is from both the recipes and the household.
    for (const [index, item] of own.entries()) moveOwn(item, place, recipe || index > 0 ? undefined : purchase);
    send();
  };
  const add = (text: string) => {
    // Made here, so that it is the same item however many times it is sent.
    const id = crypto.randomUUID();
    addWaitingOwn({ id, item: { id, text, place: null, markedOn: null }, isNew: true });
    send();
  };
  return { move, add };
}
