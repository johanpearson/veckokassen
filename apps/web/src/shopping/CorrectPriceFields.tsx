import type { ShoppingItem } from "@veckokassen/domain";
import { useState } from "react";
import { keyOf } from "../stores/store";
import { storeName } from "../stores/store-name";
import { correctableWares } from "./correctable-wares";
import { correctPriceTexts } from "./correct-price.texts";
import type { ListStore } from "./list-stores";
import { PaidForm } from "./PaidForm";
import { PriceSelect } from "./PriceSelect";
import type { PaidPrice } from "./save-paid-price";

export interface PaidInStore extends PaidPrice {
  readonly store: ListStore;
}

export interface CorrectPriceFieldsProps {
  items: readonly ShoppingItem[];
  stores: readonly ListStore[];
  isBusy: boolean;
  /** false when it was not saved. */
  onSave: (paid: PaidInStore) => Promise<boolean>;
}

/** First which store, when there are several, then which ware, and then what it cost. */
export function CorrectPriceFields({ items, stores, isBusy, onSave }: CorrectPriceFieldsProps) {
  const [store, setStore] = useState(stores.length === 1 ? stores[0] : undefined);
  const [name, setName] = useState("");
  const wares = store ? correctableWares(items, store) : [];
  const ware = wares.find((each) => each.name === name);
  const chooseStore = (key: string) => {
    setStore(stores.find((each) => keyOf(each) === key));
    setName("");
  };
  return (
    <>
      {stores.length > 1 && <PriceSelect label={correctPriceTexts.store} empty={correctPriceTexts.chooseStore} options={stores.map((each) => [keyOf(each), storeName(each)])} value={store ? keyOf(store) : ""} isBusy={isBusy} onChoose={chooseStore} />}
      {store && <PriceSelect label={correctPriceTexts.ware} empty={correctPriceTexts.chooseWare} options={wares.map((each) => [each.name, correctPriceTexts.wareName(each)])} value={name} isBusy={isBusy} onChoose={setName} />}
      {store && ware && <PaidForm key={`${keyOf(store)} ${name}`} ware={ware} store={store} isBusy={isBusy} onSave={(kronor) => onSave({ ware: name, store, kronor })} />}
    </>
  );
}
