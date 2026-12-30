import { type ReactNode, useState } from "react";
import { ChooseProductSheet } from "../stores/ChooseProductSheet";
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
import type { PriceSource } from "./list-stores";
import { UsuallyAtHome } from "./UsuallyAtHome";
import { useItemMenu } from "./use-item-menu";
import { useRowActions } from "./use-row-actions";

interface ShoppingItemsProps extends Pick<CorrectPriceFieldsProps, "sources"> {
  toBuy: readonly ListRow[];
  /** Whose prices to show. */
  store: PriceSource;
  atHome: readonly ListRow[];
  /** Those to buy that are usually at home. */
  toAsk: readonly ListRow[];
  onAsked: (rows: readonly ListRow[]) => void;
  onMove: (row: ListRow, place: NewPlace, store: PriceSource) => void;
  onLatest: (latest: LatestOnList | undefined) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

export function ShoppingItems({ toBuy, store, sources, atHome, toAsk, onAsked, onMove, onLatest, children }: ShoppingItemsProps) {
  const { menu, openMenu, closeMenu } = useItemMenu(toBuy);
  /** As the list was when it was opened, so that the person never writes a price for another store if the list changes meanwhile. */
  const [correcting, setCorrecting] = useState<Pick<CorrectPriceFieldsProps, "item" | "sources">>();
  /** The ware whose product in the stores is being chosen. */
  const [choosing, setChoosing] = useState<string>();
  const { settling, boxRef, buttonRef, check, haveIt, haveAll, focusOn, putBack, remove } = useRowActions({ toBuy, move: (row, place) => onMove(row, place, store), onLatest });
  const answer = (work: () => void) => () => {
    onAsked(toAsk);
    work();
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
        <UsuallyAtHome rows={toAsk} onHaveAll={answer(() => haveAll(toAsk))} onNotNow={answer(() => toAsk[0] && focusOn(toAsk[0]))} />
        <ItemGroups toBuy={toBuy} settling={settling} store={store} actions={{ boxRef, buttonRef, onCheck: check, onHaveIt: haveIt, onMore: more }} />
        <AtHomeItems rows={atHome} buttonRef={buttonRef} onPutBack={putBack} />
      </div>
      {menu && <ItemMenu row={menu} sources={sources} store={store} onHaveIt={() => haveIt(menu)} onCorrect={() => setCorrecting({ item: menu.item, sources })} onChooseProduct={() => setChoosing(menu.item.name)} onWatch={() => watch(menu)} onRemove={() => remove(menu)} onClose={closeMenu} />}
      {correcting && <CorrectPriceDialog {...correcting} onSaved={(paid) => onLatest({ text: correctPriceTexts.saved(paid) })} onClose={() => setCorrecting(undefined)} />}
      {choosing && <ChooseProductSheet ware={choosing} onClose={() => setChoosing(undefined)} />}
    </>
  );
}
