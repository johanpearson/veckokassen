import { costOf } from "@veckokassen/domain";
import { ReceptApiLink } from "../recipes/ReceptApiLink";
import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import { AboutList } from "./AboutList";
import { AboutPrices } from "./AboutPrices";
import { byPlace } from "./by-place";
import { NoListYet } from "./NoListYet";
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
      <ShoppingTop week={week} cost={cost} budget={list?.budget} />
      <main className="shopping-main">
        {/* The list says itself when it cannot be reached. */}
        {problem && problem !== "unreachable" && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {list ? (
          <ShoppingItems toBuy={toBuy} atHome={atHome} onChange={change}>
            <AboutList week={week} list={list} outcome={outcome} hasNetwork={hasNetwork} />
          </ShoppingItems>
        ) : (
          <NoListYet isUnreachable={outcome === "unreachable"} />
        )}
        {list?.hasReceptApi && <ReceptApiLink />}
      </main>
      <AboutPrices cost={cost} atHome={atHome} />
    </div>
  );
}
