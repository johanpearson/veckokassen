import { keyOf } from "../stores/store";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";
import type { StoreChoice } from "./store-choice";

interface OtherStoresProps {
  choice: StoreChoice;
  onChoose: (store: ListStore) => void;
}

/** What the whole list costs in the other stores. A press chooses one of them instead. */
export function OtherStores({ choice, onChoose }: OtherStoresProps) {
  if (choice.others.length === 0) return null;
  const uncertain = [choice, ...choice.others].filter(({ isUncertain }) => isUncertain);
  return (
    <section className="other-stores">
      <ul aria-label={shoppingTexts.otherStores}>
        {choice.others.map((other) => (
          <li key={keyOf(other.store)}>
            <button type="button" onClick={() => onChoose(other.store)}>
              <strong>{shoppingTexts.sumIn(other)}</strong> <span>{shoppingTexts.estimatedIn(other)}</span>
            </button>
          </li>
        ))}
      </ul>
      {uncertain.length > 0 && <p>{shoppingTexts.uncertain(uncertain)}</p>}
    </section>
  );
}
