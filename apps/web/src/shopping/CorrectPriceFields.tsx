import type { ShoppingItem } from "@veckokassen/domain";
import { useState } from "react";
import { keyOf } from "../stores/store";
import { type CorrectableWare, correctableWare } from "./correctable-ware";
import { correctPriceTexts } from "./correct-price.texts";
import type { ListStore, PriceSource } from "./list-stores";
import { PaidForm } from "./PaidForm";
import { PriceSelect } from "./PriceSelect";
import type { PaidPrice } from "./save-paid-price";

export interface PaidInStore extends PaidPrice {
  /** undefined for the price that holds in all of them. */
  readonly store: ListStore | undefined;
}

export interface CorrectPriceFieldsProps {
  item: ShoppingItem;
  /** Where a price can be corrected, from listPrices. */
  sources: readonly PriceSource[];
  isBusy: boolean;
  /** false when it was not saved. */
  onSave: (paid: PaidInStore) => Promise<boolean>;
}

/** Where to save a new price, or to remove the one that is shown. */
function storeToChange(source: PriceSource, { holdsInAllStores }: CorrectableWare, kronor: number | undefined): ListStore | undefined {
  const isForAll = kronor === undefined && holdsInAllStores;
  return source.chain && !isForAll ? source : undefined;
}

const sourceKey = (source: PriceSource | undefined) => (source?.chain ? keyOf(source) : "");

/** First which store, when there are several, and then what it cost. */
export function CorrectPriceFields({ item, sources, isBusy, onSave }: CorrectPriceFieldsProps) {
  const [source, setSource] = useState(sources.length === 1 ? sources[0] : undefined);
  const ware = source && correctableWare(item, source);
  return (
    <>
      {sources.length > 1 && (
        <PriceSelect
          label={correctPriceTexts.store}
          empty={correctPriceTexts.chooseStore}
          options={sources.map((each) => [sourceKey(each), correctPriceTexts.storeName(each)])}
          value={sourceKey(source)}
          isBusy={isBusy}
          onChoose={(key) => setSource(sources.find((each) => sourceKey(each) === key))}
        />
      )}
      {source && ware && <PaidForm key={sourceKey(source)} ware={ware} source={source} isBusy={isBusy} onSave={(kronor) => onSave({ ware: item.name, store: storeToChange(source, ware, kronor), kronor })} />}
    </>
  );
}
