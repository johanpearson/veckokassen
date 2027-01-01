import { storeName } from "@veckokassen/price-sources";
import { sumText } from "../recipes/price.texts";
import { keyOf } from "../stores/store";
import { hasUnevenSums } from "./has-uneven-sums";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";
import type { StoreChoice } from "./store-choice";

interface StoreSumsProps {
  choice: StoreChoice;
  onChoose: (store: ListStore) => void;
}

/** What the whole list costs in each store. A press chooses it for the week. What has no price can make a sum lower, so it is said for each store unless it is the same in all, as AboutSum says. */
export function StoreSums({ choice, onChoose }: StoreSumsProps) {
  const stores = [choice, ...choice.others];
  const uncertain = stores.filter(({ isUncertain }) => isUncertain);
  const isUneven = hasUnevenSums(choice);
  return (
    <>
      <p>{shoppingTexts.chooseStore}</p>
      <ul>
        {stores.map((each) => (
          <li key={keyOf(each.store)}>
            <button type="button" className="store-sum" aria-current={each === choice} onClick={() => onChoose(each.store)}>
              <span>
                {storeName(each.store)}{" "}
                <span className="support">
                  {each === choice && `${shoppingTexts.shown}. `}
                  {shoppingTexts.estimatesIn(each.cost)}
                  {isUneven && each.cost.withoutPrice > 0 && `, ${shoppingTexts.itemsWithoutPrice(each.cost)}`}
                </span>
              </span>{" "}
              <strong>{sumText(each.cost)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {uncertain.length > 0 && <p>{shoppingTexts.uncertain(uncertain)}</p>}
    </>
  );
}
