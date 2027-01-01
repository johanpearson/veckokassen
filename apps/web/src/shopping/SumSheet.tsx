import type { StoreCost } from "@veckokassen/domain";
import type { RefObject } from "react";
import { Sheet } from "../components/Sheet";
import { Attribution } from "../stores/Attribution";
import type { BudgetLeft } from "./budget-left";
import { AboutSum } from "./AboutSum";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";
import type { StoreChoice } from "./store-choice";
import { StoreSums } from "./StoreSums";

export interface Sum {
  readonly cost: StoreCost;
  /** When the household has a budget. It counts the days that have passed too, also when the list does not. */
  readonly budget: BudgetLeft | undefined;
  readonly choice: StoreChoice | undefined;
}

interface SumSheetProps extends Sum {
  ref: RefObject<HTMLDialogElement | null>;
  onChoose: (store: ListStore) => void;
}

/** What the list costs in each store, and everything else about the sum. */
export function SumSheet({ ref, cost, budget, choice, onChoose }: SumSheetProps) {
  const compared = choice?.others.length ? choice : undefined;
  return (
    <Sheet ref={ref} title={compared ? shoppingTexts.inStores : shoppingTexts.aboutSum}>
      {compared && <StoreSums choice={compared} onChoose={onChoose} />}
      {!compared && cost.toBuy > 0 && <p>{shoppingTexts.estimates(cost)}</p>}
      <AboutSum cost={cost} budget={budget} choice={choice} />
      {choice && <Attribution />}
    </Sheet>
  );
}
