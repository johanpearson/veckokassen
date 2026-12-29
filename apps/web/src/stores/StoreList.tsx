import { Surface } from "../components/Surface";
import { Attribution } from "./Attribution";
import { keyOf, type Store } from "./store";
import { StoreRow } from "./StoreRow";
import { waresUrl } from "./stores-url";
import { storesTexts } from "./stores.texts";

interface StoreListProps {
  stores: readonly Store[];
  onChange: (store: Store, part: Partial<Store>) => void;
}

export function StoreList({ stores, onChange }: StoreListProps) {
  return (
    <>
      <Surface look="milk" className="rows-card">
        <ul className="rows" aria-label={storesTexts.list}>
          {stores.map((store) => (
            <StoreRow key={keyOf(store)} store={store} onChange={(part) => onChange(store, part)} />
          ))}
        </ul>
      </Surface>
      <Attribution />
      {stores.some(({ isChosen }) => isChosen) && (
        <a className="main-button" href={waresUrl}>
          {storesTexts.toWares}
        </a>
      )}
    </>
  );
}
