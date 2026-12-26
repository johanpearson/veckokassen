import type { StoreCost } from "@veckokassen/domain";
import { useRef } from "react";
import type { Week } from "../week/use-week";
import { weekUrl } from "../week/week-url";
import type { ListStore } from "./list-stores";
import { OtherStores } from "./OtherStores";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingSum } from "./ShoppingSum";
import type { StoreChoice } from "./store-choice";
import type { ChoosingStore } from "./use-choosing-store";

interface ShoppingTopProps {
  week: Week;
  cost: StoreCost;
  /** In kronor, when the household has a budget. */
  budgetLeft: number | undefined;
  choice: StoreChoice | undefined;
  choosing: ChoosingStore;
}

export function ShoppingTop({ week, cost, budgetLeft, choice, choosing }: ShoppingTopProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  /** The pressed button disappears, so the focus follows the store to its new place. */
  const choose = async (store: ListStore) => void ((await choosing.choose(store)) && heading.current?.focus());
  return (
    <header className="shopping-top">
      <div>
        <h1 ref={heading} tabIndex={-1}>
          {choice ? shoppingTexts.shopAt(choice) : shoppingTexts.title}
        </h1>
        <a href={weekUrl(week.name)}>{shoppingTexts.recipes}</a>
      </div>
      <ShoppingSum week={week} cost={cost} budgetLeft={budgetLeft} hasStore={choice !== undefined} />
      {choice && <OtherStores choice={choice} onChoose={(store) => void choose(store)} />}
      {choosing.isLost && <p role="alert">{shoppingTexts.storeNotSaved}</p>}
      {cost.withoutPrice > 0 && <p className="without-price">{shoppingTexts.withoutPrice(cost)}</p>}
    </header>
  );
}
