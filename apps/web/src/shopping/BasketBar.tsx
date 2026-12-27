import { useRef } from "react";
import { Sheet } from "../design/Sheet";
import type { Week } from "../week/use-week";
import { shoppingUrl, weekUrl } from "../week/week-url";
import type { Weeks } from "../week/WeekSwitch";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

interface BasketBarProps extends Weeks {
  week: Week;
  /** undefined when the list is not known. */
  toBuy: readonly ItemToBuy[] | undefined;
}

/** How many that are in the basket, and which week the recipes are for. */
export function BasketBar({ week, thisWeek, nextWeek, toBuy }: BasketBarProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const close = () => sheet.current?.close();
  return (
    <>
      <div className="basket">
        {toBuy && <output>{shoppingTexts.inBasket(toBuy)}</output>}
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
          {shoppingTexts.week(week)}
        </button>
      </div>
      <Sheet ref={sheet} title={shoppingTexts.recipesOnList}>
        <ul>
          {[thisWeek, nextWeek].map((name) => (
            <li key={name}>
              <a className="two-lines" href={shoppingUrl(name)} aria-current={name === week.name && "page"} onClick={close}>
                {shoppingTexts.weekIn({ name }, name === thisWeek)} {name === week.name && <span className="support">{shoppingTexts.shown}</span>}
              </a>
            </li>
          ))}
          <li>
            <a href={weekUrl(week.name)}>{shoppingTexts.recipes}</a>
          </li>
        </ul>
      </Sheet>
    </>
  );
}
