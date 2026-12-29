import { storeName } from "@veckokassen/price-sources";
import { CheckBox } from "../components/CheckBox";
import type { Store } from "./store";
import { storesTexts } from "./stores.texts";

interface StoreRowProps {
  store: Store;
  onChange: (part: Partial<Store>) => void;
}

export function StoreRow({ store, onChange }: StoreRowProps) {
  return (
    <li>
      <label className="tick">
        <CheckBox isChecked={store.isChosen} onCheck={(isChosen) => onChange({ isChosen })} />
        <span>
          {storeName(store)}
          <span className="support">{storesTexts.about(store)}</span>
          {store.isChosen && <span className="support">{storesTexts.pricesFetched(store)}</span>}
        </span>
      </label>
      {store.isChosen && (
        <label className="tick card-tick">
          <CheckBox label={storesTexts.cardIn(store)} isChecked={store.hasCard} onCheck={(hasCard) => onChange({ hasCard })} />
          {storesTexts.card}
        </label>
      )}
    </li>
  );
}
