import type { ListRow, Place } from "./list-rows";
import { dayOf, type OwnItem } from "./own-item";
import { addWaiting, addWaitingList, addWaitingOwn } from "./phone-list";
import type { ListChange } from "./own-list";
import { shoppingTexts } from "./shopping.texts";

/** Off the list is not bought. Then the recipes' part of the row is off it for the week. */
export type NewPlace = Place | "removed";

function moveOwn(item: OwnItem, place: NewPlace) {
  const marked = place === "list" ? { place: null, markedOn: null } : place !== "removed" && { place, markedOn: dayOf(new Date()) };
  addWaitingOwn({ id: item.id, item: marked ? { ...item, ...marked } : undefined });
}

interface Asked {
  readonly week: string;
  /** What is written goes here. undefined is Mat. */
  readonly listId: string | undefined;
}

/** Shown at once, and sent when there is a network. */
export function listChanges({ week, listId }: Asked, send: () => void) {
  const move = ({ recipe, own }: ListRow, place: NewPlace) => {
    if (recipe) addWaiting({ week, item: recipe.name, ...(place !== "list" && { quantity: shoppingTexts.quantity(recipe), isAtHome: place === "home", isRemoved: place === "removed" }) });
    for (const item of own) moveOwn(item, place);
    send();
  };
  const add = (text: string) => {
    // Made here, so that it is the same item however many times it is sent.
    const id = crypto.randomUUID();
    addWaitingOwn({ id, item: { id, listId: listId ?? null, text, place: null, markedOn: null }, isNew: true });
    send();
  };
  const changeList = (change: ListChange) => {
    addWaitingList(change);
    send();
  };
  return { move, add, changeList };
}
