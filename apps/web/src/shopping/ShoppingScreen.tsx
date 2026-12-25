import { costOf } from "@veckokassen/domain";
import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import { AboutPrices } from "./AboutPrices";
import { byPlace } from "./by-place";
import { NoListYet } from "./NoListYet";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingItems } from "./ShoppingItems";
import { ShoppingTop } from "./ShoppingTop";
import { useShoppingList } from "./use-shopping-list";

/** Always made from the week's recipes, so it follows when they change. */
export function ShoppingScreen({ week }: { week: Week }) {
  const { name, problem } = week;
  const { list, marks, outcome, hasNetwork, change } = useShoppingList(name);
  const { toBuy, atHome } = byPlace(list?.items ?? [], marks);
  const cost = costOf(toBuy.map(({ item }) => item));
  return (
    <div className="page">
      <ShoppingTop week={week} cost={cost} />
      <main className="shopping-main">
        {/* The list says itself when it cannot be reached. */}
        {problem && problem !== "unreachable" && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {list ? (
          <ShoppingItems toBuy={toBuy} atHome={atHome} onChange={change}>
            {outcome === "unreachable" && <p role="alert">{shoppingTexts.saved(list, hasNetwork)}</p>}
            {outcome === "refused" && <p role="alert">{shoppingTexts.refused}</p>}
            {list.items.length === 0 && <p>{shoppingTexts.empty(week)}</p>}
          </ShoppingItems>
        ) : (
          <NoListYet isUnreachable={outcome === "unreachable"} />
        )}
      </main>
      <AboutPrices cost={cost} atHome={atHome} />
    </div>
  );
}
