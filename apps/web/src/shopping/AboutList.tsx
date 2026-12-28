import type { Week } from "../week/use-week";
import { weekUrl } from "../week/week-url";
import { listsTexts } from "./lists.texts";
import { NoListYet } from "./NoListYet";
import type { FetchedList } from "./phone-list";
import { shoppingTexts } from "./shopping.texts";
import type { Outcome } from "./sync-list";

export interface AboutListProps {
  week: Week;
  /** undefined when the phone has never had the week. */
  list: FetchedList | undefined;
  /** Nothing is needed any more this week. */
  isDone: boolean;
  outcome: Outcome | undefined;
  hasNetwork: boolean;
}

/** Without recipes, nobody has asked for a week, and then the usual lunch boxes are not missing anything. */
const withoutDishIn = ({ items, lunchboxesWithoutDish = 0 }: FetchedList) => (items.length > 0 ? lunchboxesWithoutDish : 0);
const lacksRecipes = (list: FetchedList, isDone: boolean) => withoutDishIn(list) > 0 || (isDone && list.items.length === 0);

/** What the person needs to know about the list. */
export function AboutList({ week, list, isDone, outcome, hasNetwork }: AboutListProps) {
  if (!list) return <NoListYet isUnreachable={outcome === "unreachable"} />;
  const withoutDish = withoutDishIn(list);
  return (
    <>
      {outcome === "unreachable" && <p role="alert">{shoppingTexts.saved(list, hasNetwork)}</p>}
      {isDone && <p>{list.items.length === 0 ? listsTexts.empty : shoppingTexts.nothingLeft}</p>}
      {withoutDish > 0 && <p>{shoppingTexts.withoutDish(withoutDish)}</p>}
      {lacksRecipes(list, isDone) && (
        <a className="text-button" href={weekUrl(week.name)}>
          {shoppingTexts.recipes}
        </a>
      )}
    </>
  );
}
