import { storeName } from "@veckokassen/price-sources";
import { kronorText } from "../recipes/price.texts";
import { keyOf } from "../stores/store";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";
import type { StoreChoice } from "./store-choice";

interface StoreSumsProps {
  choice: StoreChoice;
  onChoose: (store: ListStore) => void;
}

/** What the whole list costs in each store. A press chooses it for the week. */
export function StoreSums({ choice, onChoose }: StoreSumsProps) {
  const stores = [choice, ...choice.others];
  const uncertain = stores.filter(({ isUncertain }) => isUncertain);
  return (
    <>
      <ul>
        {stores.map((each) => (
          <li key={keyOf(each.store)}>
            <button type="button" className="store-sum" aria-current={each === choice} onClick={() => onChoose(each.store)}>
              <span>
                {storeName(each.store)}{" "}
                <span className="support">
                  {each === choice && `${shoppingTexts.shown}. `}
                  {shoppingTexts.aboutSumIn(each)}
                </span>
              </span>{" "}
              <strong>{kronorText(each.cost.toBuy)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {uncertain.length > 0 && <p>{shoppingTexts.uncertain(uncertain)}</p>}
    </>
  );
}
