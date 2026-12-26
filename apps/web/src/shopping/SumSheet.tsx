import type { StoreCost } from "@veckokassen/domain";
import type { RefObject } from "react";
import { Sheet } from "../design/Sheet";
import { Attribution } from "../stores/Attribution";
import { AboutSum } from "./AboutSum";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";
import type { StoreChoice } from "./store-choice";
import { StoreSums } from "./StoreSums";

export interface Sum {
  readonly cost: StoreCost;
  /** In kronor, when the household has a budget. It is for the whole week, also when the list no longer is. */
  readonly budgetLeft: number | undefined;
  readonly choice: StoreChoice | undefined;
}

interface SumSheetProps extends Sum {
  ref: RefObject<HTMLDialogElement | null>;
  onChoose: (store: ListStore) => void;
}

/** What the list costs in each store, and everything else about the sum. */
export function SumSheet({ ref, cost, budgetLeft, choice, onChoose }: SumSheetProps) {
  const compared = choice?.others.length ? choice : undefined;
  const isEstimatedAlone = !compared && cost.toBuy > 0;
  return (
    <Sheet ref={ref} title={compared ? shoppingTexts.inStores : shoppingTexts.aboutSum}>
      {compared && <StoreSums choice={compared} onChoose={onChoose} />}
      {isEstimatedAlone && <p>{shoppingTexts.estimates(cost)}</p>}
      <AboutSum cost={cost} budgetLeft={budgetLeft} />
      {choice && <Attribution />}
    </Sheet>
  );
}
