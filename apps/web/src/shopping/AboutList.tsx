import type { Week } from "../week/use-week";
import { weekUrl } from "../week/week-url";
import { NoListYet } from "./NoListYet";
import type { FetchedList } from "./phone-list";
import { shoppingTexts } from "./shopping.texts";
import type { Outcome } from "./sync-list";

interface AboutListProps {
  week: Week;
  /** undefined when the phone has never had the week. */
  list: FetchedList | undefined;
  /** Nothing is needed any more this week. */
  isDone: boolean;
  outcome: Outcome | undefined;
  hasNetwork: boolean;
}

/** With only own wares, nobody has asked for recipes. */
const lacksRecipes = ({ items, lunchboxesWithoutDish = 0 }: FetchedList, isDone: boolean) => lunchboxesWithoutDish > 0 || (isDone && items.length === 0);

/** What the person needs to know about the list. */
export function AboutList({ week, list, isDone, outcome, hasNetwork }: AboutListProps) {
  if (!list) return <NoListYet isUnreachable={outcome === "unreachable"} />;
  const { items, lunchboxesWithoutDish = 0 } = list;
  return (
    <>
      {outcome === "unreachable" && <p role="alert">{shoppingTexts.saved(list, hasNetwork)}</p>}
      {outcome === "refused" && <p role="alert">{shoppingTexts.refused}</p>}
      {isDone && <p>{items.length === 0 ? shoppingTexts.empty(week) : shoppingTexts.nothingLeft}</p>}
      {lunchboxesWithoutDish > 0 && <p>{shoppingTexts.withoutDish(lunchboxesWithoutDish)}</p>}
      {lacksRecipes(list, isDone) && (
        <a className="text-button" href={weekUrl(week.name)}>
          {shoppingTexts.recipes}
        </a>
      )}
    </>
  );
}
