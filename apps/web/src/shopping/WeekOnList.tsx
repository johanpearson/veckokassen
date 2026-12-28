import { useRef } from "react";
import { Sheet } from "../components/Sheet";
import type { Week } from "../week/use-week";
import { shoppingUrl, weekUrl } from "../week/week-url";
import type { Weeks } from "../week/WeekSwitch";
import { shoppingTexts } from "./shopping.texts";

/** Which week the recipes on Mat are for. */
export function WeekOnList({ week, thisWeek, nextWeek }: Weeks & { week: Week }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const close = () => sheet.current?.close();
  return (
    <>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {shoppingTexts.week(week)}
      </button>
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
