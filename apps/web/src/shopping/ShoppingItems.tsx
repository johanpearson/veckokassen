import { type ReactNode, useState } from "react";
import { watchFromList } from "../watching/watch-from-list";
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
  onMove: (row: ListRow, place: NewPlace, store: ListStore | undefined) => void;
  onLatest: (latest: LatestOnList | undefined) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

const boxOf = (key: string) => `box ${key}`;

export function ShoppingItems({ toBuy, store, stores, atHome, onMove, onLatest, children }: ShoppingItemsProps) {
  const { menu, openMenu, closeMenu } = useItemMenu(toBuy);
  /** As the list was when it was opened, so that the person never writes a price for another store if the list changes meanwhile. */
  const [correcting, setCorrecting] = useState<Pick<CorrectPriceFieldsProps, "item" | "stores">>();
  const { refFor, focusOn } = useFocus();
  const buttonRef = ({ key }: ListRow) => refFor(key);
  const correctable = store ? [store] : stores;

  const move = (row: ListRow, place: NewPlace) => onMove(row, place, store);
  const check = (row: ListRow, isNowChecked: boolean) => {
    onLatest(undefined);
    focusOn(boxOf(isNowChecked ? nextToBuy(toBuy, row.key) : row.key));
    move(row, isNowChecked ? "basket" : "list");
  };
  const putBack = (row: ListRow, place: "basket" | "list") => {
    focusOn(row.key);
    onLatest(undefined);
    move(row, place);
  };
  const undoFor = (row: ListRow) => () => putBack(row, row.isChecked ? "basket" : "list");
  const haveIt = (row: ListRow) => {
    focusOn(row.key);
    onLatest({ text: shoppingTexts.isAtHome(row.item), gone: row.key, undo: undoFor(row) });
    move(row, "home");
  };
  const remove = (row: ListRow) => {
    focusOn(nextToBuy(toBuy, row.key));
    onLatest({ text: shoppingTexts.isRemoved(row.item), gone: row.key, undo: undoFor(row) });
    move(row, "removed");
  };
  const watch = async ({ item }: ListRow) => onLatest({ text: await watchFromList({ ware: item.name }) });
  const more = (row: ListRow) => {
    onLatest(undefined);
    openMenu(row);
  };

  return (
    <>
      <div className="shopping">
        {children}
        <ItemGroups toBuy={toBuy} store={store} actions={{ boxRef: ({ key }) => refFor(boxOf(key)), buttonRef, onCheck: check, onMore: more }} />
        <AtHomeItems rows={atHome} buttonRef={buttonRef} onPutBack={(row) => putBack(row, "list")} />
      </div>
      {menu && <ItemMenu row={menu} stores={correctable} store={store} onHaveIt={() => haveIt(menu)} onCorrect={() => setCorrecting({ item: menu.item, stores: correctable })} onWatch={() => watch(menu)} onRemove={() => remove(menu)} onClose={closeMenu} />}
      {correcting && <CorrectPriceDialog {...correcting} onSaved={(paid) => onLatest({ text: correctPriceTexts.saved(paid) })} onClose={() => setCorrecting(undefined)} />}
    </>
  );
}
