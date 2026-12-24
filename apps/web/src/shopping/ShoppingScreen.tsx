import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import { weekUrl } from "../week/week-url";
import { NoListYet } from "./NoListYet";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingItems } from "./ShoppingItems";
import { useShoppingList } from "./use-shopping-list";

/** Always made from the week's recipes, so it follows when they change. */
export function ShoppingScreen({ week }: { week: Week }) {
  const { name, problem } = week;
  const { list, checked, outcome, hasNetwork, change } = useShoppingList(name);
  return (
    <div className="page">
      <header className="shopping-top">
        <div>
          <h1>{shoppingTexts.title}</h1>
          <a href={weekUrl(name)}>{shoppingTexts.recipes}</a>
        </div>
        <p>{shoppingTexts.week(week)}</p>
      </header>
      <main>
        {/* The list says itself when it cannot be reached. */}
        {problem && problem !== "unreachable" && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {list ? (
          <ShoppingItems list={list} checked={checked} onChange={change}>
            {outcome === "unreachable" && <p role="alert">{shoppingTexts.saved(list, hasNetwork)}</p>}
            {outcome === "refused" && <p role="alert">{shoppingTexts.refused}</p>}
            {list.items.length === 0 && <p>{shoppingTexts.empty(week)}</p>}
          </ShoppingItems>
        ) : (
          <NoListYet isUnreachable={outcome === "unreachable"} />
        )}
      </main>
    </div>
  );
}
