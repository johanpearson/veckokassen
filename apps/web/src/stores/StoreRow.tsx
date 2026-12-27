import { storeName } from "@veckokassen/price-sources";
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
        <input type="checkbox" checked={store.isChosen} onChange={({ target }) => onChange({ isChosen: target.checked })} />
        <span>
          {storeName(store)}
          <span className="support">{storesTexts.about(store)}</span>
          {store.isChosen && <span className="support">{storesTexts.pricesFetched(store)}</span>}
        </span>
      </label>
      {store.isChosen && (
        <label className="tick card-tick">
          <input type="checkbox" checked={store.hasCard} aria-label={storesTexts.cardIn(store)} onChange={({ target }) => onChange({ hasCard: target.checked })} />
          {storesTexts.card}
        </label>
      )}
    </li>
  );
}
