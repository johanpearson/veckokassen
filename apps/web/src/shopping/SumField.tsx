import type { RefObject } from "react";
import { storeName } from "@veckokassen/price-sources";
import { kronorText } from "../recipes/price.texts";
import { budgetTexts } from "../week/budget.texts";
import { shoppingTexts } from "./shopping.texts";
import type { Sum } from "./SumSheet";

interface SumFieldProps extends Sum {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The last choice of a store was not saved. */
  isLost: boolean;
  onOpen: () => void;
}

const hasMore = ({ cost, budgetLeft, choice }: Sum) => choice !== undefined || budgetLeft !== undefined || cost.toBuy + cost.withoutPrice > 0;

/** The store and the sum. A press anywhere here opens the rest. */
export function SumField({ headingRef, isLost, onOpen, ...sum }: SumFieldProps) {
  const { cost, budgetLeft = 0, choice } = sum;
  return (
    <header className="shopping-top">
      <div>
        <h1 ref={headingRef} tabIndex={-1}>
          {choice ? storeName(choice.store) : shoppingTexts.title}
        </h1>{" "}
        {hasMore(sum) && (
          <button type="button" aria-haspopup="dialog" onClick={onOpen}>
            {choice?.others.length ? shoppingTexts.compare : shoppingTexts.aboutSum}
          </button>
        )}
      </div>{" "}
      {cost.toBuy > 0 && <p className="shopping-total">{kronorText(cost.toBuy)}</p>}{" "}
      {budgetLeft < 0 && <p className="over-budget">{budgetTexts.over({ left: budgetLeft })}</p>}
      {isLost && <p role="alert">{shoppingTexts.storeNotSaved}</p>}
    </header>
  );
}
