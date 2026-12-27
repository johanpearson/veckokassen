import type { ShoppingItem } from "@veckokassen/domain";
import { type ReactNode, useState } from "react";
import { AtHomeItems } from "./AtHomeItems";
import { correctPriceTexts } from "./correct-price.texts";
import { CorrectPriceDialog } from "./CorrectPriceDialog";
import type { CorrectPriceFieldsProps } from "./CorrectPriceFields";
import { ItemGroups } from "./ItemGroups";
import { ItemMenu } from "./ItemMenu";
import type { LatestOnList } from "./latest-on-list";
import type { NewPlace } from "./list-changes";
import type { ListRow } from "./list-rows";
import type { ListStore } from "./list-stores";
import { nextToBuy } from "./next-to-buy";
import { shoppingTexts } from "./shopping.texts";
import { useFocus } from "./use-focus";
import { useItemMenu } from "./use-item-menu";

interface ShoppingItemsProps {
  toBuy: readonly ListRow[];
  /** Whose prices to show. When none is suggested, a price can be corrected in all stores. */
  store: ListStore | undefined;
  stores: readonly ListStore[];
  atHome: readonly ListRow[];
  onMove: (row: ListRow, place: NewPlace) => void;
  onLatest: (latest: LatestOnList | undefined) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

const boxOf = (name: string) => `box ${name}`;

export function ShoppingItems({ toBuy, store, stores, atHome, onMove, onLatest, children }: ShoppingItemsProps) {
  const { menu, openMenu, closeMenu } = useItemMenu(toBuy);
  /** As the list was when it was opened, so that the person never writes a price for another store if the list changes meanwhile. */
  const [correcting, setCorrecting] = useState<Pick<CorrectPriceFieldsProps, "item" | "stores">>();
  const { refFor, focusOn } = useFocus();
  const buttonRef = ({ name }: ShoppingItem) => refFor(name);
  const correctable = store ? [store] : stores;

  const check = (row: ListRow, isNowChecked: boolean) => {
    onLatest(undefined);
    focusOn(boxOf(isNowChecked ? nextToBuy(toBuy, row.item.name) : row.item.name));
    onMove(row, isNowChecked ? "basket" : "list");
  };
  const putBack = (row: ListRow, place: "basket" | "list") => {
    focusOn(row.item.name);
    onLatest(undefined);
    onMove(row, place);
  };
  const undoFor = (row: ListRow) => () => putBack(row, row.isChecked ? "basket" : "list");
  const haveIt = (row: ListRow) => {
    const { item } = row;
    focusOn(item.name);
    onLatest({ text: shoppingTexts.isAtHome(item), atHome: item.name, undo: undoFor(row) });
    onMove(row, "home");
  };
  const remove = (row: ListRow) => {
    const { item } = row;
    focusOn(nextToBuy(toBuy, item.name));
    onLatest({ text: shoppingTexts.isRemoved(item), removed: item.name, undo: undoFor(row) });
    onMove(row, "removed");
  };
  const more = (row: ListRow) => {
    onLatest(undefined);
    openMenu(row);
  };

  return (
    <>
      <div className="shopping">
        {children}
        <ItemGroups toBuy={toBuy} store={store} actions={{ boxRef: ({ name }) => refFor(boxOf(name)), buttonRef, onCheck: check, onMore: more }} />
        <AtHomeItems rows={atHome} buttonRef={buttonRef} onPutBack={(row) => putBack(row, "list")} />
      </div>
      {menu && <ItemMenu row={menu} stores={correctable} store={store} onHaveIt={() => haveIt(menu)} onCorrect={() => setCorrecting({ item: menu.item, stores: correctable })} onRemove={() => remove(menu)} onClose={closeMenu} />}
      {correcting && <CorrectPriceDialog {...correcting} onSaved={(paid) => onLatest({ text: correctPriceTexts.saved(paid) })} onClose={() => setCorrecting(undefined)} />}
    </>
  );
}
