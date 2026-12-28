import { Price } from "../components/Price";
import type { ListRow } from "../shopping/list-rows";
import type { PriceSource } from "../shopping/list-stores";
import { rowPurchase } from "../shopping/on-list";
import { scanTexts } from "./scan.texts";

interface AboutWareProps {
  /** As it was before it was scanned. */
  row: ListRow;
  store: PriceSource;
}

export function AboutWare({ row, store }: AboutWareProps) {
  const purchase = rowPurchase(row, store);
  return (
    <>
      <strong>{scanTexts.nameOf(row)}</strong> {purchase && <Price kind={purchase.kind} kronor={purchase.kronor} />} <span className="support">{row.isChecked ? scanTexts.wasInBasket : scanTexts.isInBasket}</span>
    </>
  );
}
