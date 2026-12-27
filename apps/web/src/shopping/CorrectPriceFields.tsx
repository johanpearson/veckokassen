import type { ShoppingItem } from "@veckokassen/domain";
import { useState } from "react";
import { storeName } from "@veckokassen/price-sources";
import { keyOf } from "../stores/store";
import { correctableWare } from "./correctable-ware";
import { correctPriceTexts } from "./correct-price.texts";
import type { ListStore } from "./list-stores";
import { PaidForm } from "./PaidForm";
import { PriceSelect } from "./PriceSelect";
import type { PaidPrice } from "./save-paid-price";

export interface PaidInStore extends PaidPrice {
  readonly store: ListStore;
}

export interface CorrectPriceFieldsProps {
  item: ShoppingItem;
  stores: readonly ListStore[];
  isBusy: boolean;
  /** false when it was not saved. */
  onSave: (paid: PaidInStore) => Promise<boolean>;
}

/** First which store, when there are several, and then what it cost. */
export function CorrectPriceFields({ item, stores, isBusy, onSave }: CorrectPriceFieldsProps) {
  const [store, setStore] = useState(stores.length === 1 ? stores[0] : undefined);
  const ware = store && correctableWare(item, store);
  return (
    <>
      {stores.length > 1 && (
        <PriceSelect
          label={correctPriceTexts.store}
          empty={correctPriceTexts.chooseStore}
          options={stores.map((each) => [keyOf(each), storeName(each)])}
          value={store ? keyOf(store) : ""}
          isBusy={isBusy}
          onChoose={(key) => setStore(stores.find((each) => keyOf(each) === key))}
        />
      )}
      {store && ware && <PaidForm key={keyOf(store)} ware={ware} store={store} isBusy={isBusy} onSave={(kronor) => onSave({ ware: item.name, store, kronor })} />}
    </>
  );
}
