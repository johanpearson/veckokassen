import type { ShoppingItem, StorePurchase, StoreWithPrices } from "@veckokassen/domain";
import type { RefCallback } from "react";
import { Badge } from "../components/Badge";
import { icons } from "../home/icons";
import type { ListRow } from "./list-rows";
import { rowPurchase } from "./on-list";
import { ownText } from "./own-ware.texts";
import { shoppingTexts } from "./shopping.texts";

export interface RowActions {
  readonly boxRef: (row: ListRow) => RefCallback<HTMLElement>;
  readonly buttonRef: (row: ListRow) => RefCallback<HTMLElement>;
  readonly onCheck: (row: ListRow, isNowChecked: boolean) => void;
  readonly onMore: (row: ListRow) => void;
}

interface ShoppingRowProps extends RowActions {
  row: ListRow;
  store: StoreWithPrices | undefined;
}

/** The color of an offer is for what is left to find in the shop. */
const labelOf = ({ kind }: StorePurchase, isChecked: boolean) => (isChecked && kind === "offer" ? undefined : shoppingTexts.labels[kind]);

/** What the campaign asks for, or that no recipe says how much. */
const aboutItem = (item: ShoppingItem, purchase: StorePurchase | undefined) => (purchase?.kind === "offer" ? shoppingTexts.offer(purchase) : item.quantities.length === 0 && shoppingTexts.noAmount);

export function ShoppingRow({ row, store, boxRef, buttonRef, onCheck, onMore }: ShoppingRowProps) {
  const { item, isChecked } = row;
  const purchase = rowPurchase(row, store);
  const label = purchase && labelOf(purchase, isChecked);
  const quantity = shoppingTexts.rowQuantity(row, purchase);
  const about = [ownText(row), aboutItem(item, purchase)].filter(Boolean).join(". ");
  return (
    <li>
      <label>
        <input ref={boxRef(row)} type="checkbox" checked={isChecked} onChange={(event) => onCheck(row, event.target.checked)} />
        <svg viewBox="0 0 20 20" width="16" aria-hidden="true">
          <path d="M4 10.5L8.5 15L16 6" />
        </svg>
        <span>{`${item.name} ${quantity}`.trim()}</span>
        {purchase && (
          <strong>
            {" "}
            {label && (
              <>
                <Badge tone={purchase.kind === "offer" ? "terracotta" : "mist"}>{label}</Badge>{" "}
              </>
            )}
            {shoppingTexts.price(purchase)}
          </strong>
        )}
        {about && <small> {about}</small>}
      </label>
      <button ref={buttonRef(row)} type="button" className="more-button" aria-label={shoppingTexts.moreFor(row, quantity)} aria-haspopup="dialog" onClick={() => onMore(row)}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.more} />
        </svg>
      </button>
    </li>
  );
}
