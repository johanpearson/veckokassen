import type { ShoppingItem, StorePurchase, StoreWithPrices } from "@veckokassen/domain";
import type { RefCallback } from "react";
import { CheckRow } from "../components/CheckRow";
import { Kronor } from "../components/Kronor";
import { badgeOf } from "../components/price-badges";
import { PriceBadge } from "../components/PriceBadge";
import type { ListRow } from "./list-rows";
import { isOnMat, rowPurchase } from "./on-list";
import { ownText } from "./own-ware.texts";
import { shoppingTexts } from "./shopping.texts";

export interface RowActions {
  readonly boxRef: (row: ListRow) => RefCallback<HTMLElement>;
  readonly buttonRef: (row: ListRow) => RefCallback<HTMLElement>;
  readonly onCheck: (row: ListRow, isNowChecked: boolean) => void;
  readonly onHaveIt: (row: ListRow) => void;
  readonly onMore: (row: ListRow) => void;
}

interface ShoppingRowProps extends RowActions {
  row: ListRow;
  store: StoreWithPrices | undefined;
}

/** The color of an offer is for what is left to find in the shop. */
const shownKind = ({ kind }: StorePurchase, isChecked: boolean) => ({ kind: isChecked && kind === "offer" ? ("fetched" as const) : kind });

/** What the campaign asks for, or that no recipe says how much. */
const aboutItem = (item: ShoppingItem, purchase: StorePurchase | undefined) => (purchase?.kind === "offer" ? shoppingTexts.offer(purchase) : item.quantities.length === 0 && shoppingTexts.noAmount);

export function ShoppingRow({ row, store, boxRef, buttonRef, onCheck, onHaveIt, onMore }: ShoppingRowProps) {
  const { item, isChecked } = row;
  const purchase = rowPurchase(row, store);
  const shown = purchase && shownKind(purchase, isChecked);
  const quantity = shoppingTexts.rowQuantity(row, purchase);
  return (
    <CheckRow
      name={item.name}
      quantity={quantity}
      badge={shown && badgeOf(shown) && <PriceBadge kind={shown.kind} />}
      about={[ownText(row), shoppingTexts.spoonText(row, purchase), aboutItem(item, purchase), item.isPartlyAtHome && shoppingTexts.partlyAtHome].filter(Boolean).join(". ")}
      isChecked={isChecked}
      onCheck={(isNowChecked) => onCheck(row, isNowChecked)}
      onHaveIt={isOnMat(row) ? () => onHaveIt(row) : undefined}
      onMore={() => onMore(row)}
      moreLabel={shoppingTexts.moreFor(row, quantity)}
      boxRef={boxRef(row)}
      moreRef={buttonRef(row)}
    >
      {purchase && <Kronor kind={purchase.kind} kronor={purchase.kronor} />}
    </CheckRow>
  );
}
