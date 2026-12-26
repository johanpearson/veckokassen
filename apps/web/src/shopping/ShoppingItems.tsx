import type { ShoppingItem } from "@veckokassen/domain";
import { type ReactNode, useState } from "react";
import type { LatestChange } from "../design/Latest";
import { AtHomeItems } from "./AtHomeItems";
import type { ItemToBuy } from "./by-place";
import type { Mark } from "./checked-items";
import { correctPriceTexts } from "./correct-price.texts";
import { CorrectPriceDialog } from "./CorrectPriceDialog";
import type { CorrectPriceFieldsProps } from "./CorrectPriceFields";
import { ItemGroups } from "./ItemGroups";
import { ItemMenu } from "./ItemMenu";
import type { ListStore } from "./list-stores";
import { nextToBuy } from "./next-to-buy";
import { shoppingTexts } from "./shopping.texts";
import { useFocus } from "./use-focus";

interface ShoppingItemsProps {
  toBuy: readonly ItemToBuy[];
  /** Whose prices to show. When none is suggested, a price can be corrected in all stores. */
  store: ListStore | undefined;
  stores: readonly ListStore[];
  atHome: readonly ShoppingItem[];
  onChange: (mark: Omit<Mark, "week">) => void;
  onLatest: (latest: LatestChange | undefined) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

const boxOf = (name: string) => `box ${name}`;

export function ShoppingItems({ toBuy, store, stores, atHome, onChange, onLatest, children }: ShoppingItemsProps) {
  const [menu, setMenu] = useState<ItemToBuy>();
  /** As the list was when it was opened, so that the person never writes a price for another store if the list changes meanwhile. */
  const [correcting, setCorrecting] = useState<Pick<CorrectPriceFieldsProps, "item" | "stores">>();
  const { refFor, focusOn } = useFocus();
  const buttonRef = ({ name }: ShoppingItem) => refFor(name);
  const correctable = store ? [store] : stores;

  const mark = (item: ShoppingItem, place: "basket" | "home" | "list") =>
    onChange(place === "list" ? { item: item.name } : { item: item.name, quantity: shoppingTexts.quantity(item), isAtHome: place === "home" });
  const check = (item: ShoppingItem, isNowChecked: boolean) => {
    onLatest(undefined);
    focusOn(boxOf(isNowChecked ? nextToBuy(toBuy, item.name) : item.name));
    mark(item, isNowChecked ? "basket" : "list");
  };
  const putBack = (item: ShoppingItem, place: "basket" | "list") => {
    focusOn(item.name);
    onLatest(undefined);
    mark(item, place);
  };
  const haveIt = ({ item, isChecked }: ItemToBuy) => {
    focusOn(item.name);
    onLatest({ text: shoppingTexts.isAtHome(item), undo: () => putBack(item, isChecked ? "basket" : "list") });
    mark(item, "home");
  };
  const openMenu = (row: ItemToBuy) => {
    onLatest(undefined);
    setMenu(row);
  };

  return (
    <>
      <div className="shopping">
        {children}
        <ItemGroups toBuy={toBuy} store={store} actions={{ boxRef: ({ name }) => refFor(boxOf(name)), buttonRef, onCheck: check, onMore: openMenu }} />
        <AtHomeItems items={atHome} buttonRef={buttonRef} onPutBack={(item) => putBack(item, "list")} />
      </div>
      {menu && <ItemMenu item={menu.item} stores={correctable} store={store} onHaveIt={() => haveIt(menu)} onCorrect={() => setCorrecting({ item: menu.item, stores: correctable })} onClose={() => setMenu(undefined)} />}
      {correcting && <CorrectPriceDialog {...correcting} onSaved={(paid) => onLatest({ text: correctPriceTexts.saved(paid) })} onClose={() => setCorrecting(undefined)} />}
    </>
  );
}
