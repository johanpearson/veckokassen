import { useState } from "react";
import { Latest } from "../design/Latest";
import { Tabs } from "../navigation/Tabs";
import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import type { Weeks } from "../week/WeekSwitch";
import { AboutList } from "./AboutList";
import { AboutPrices } from "./AboutPrices";
import { BasketBar } from "./BasketBar";
import { budgetLeft } from "./budget-left";
import { ifStillTrue, type LatestOnList } from "./latest-on-list";
import { NoListYet } from "./NoListYet";
import { ShoppingItems } from "./ShoppingItems";
import { ShoppingTop } from "./ShoppingTop";
import { listPrices } from "./store-choice";
import { useChoosingStore } from "./use-choosing-store";
import { useShoppingList } from "./use-shopping-list";

/** Always made from the week's recipes, so it follows when they change. */
export function ShoppingScreen({ week, ...weeks }: Weeks & { week: Week }) {
  const { name, problem } = week;
  const { list, toBuy, atHome, wholeWeek, outcome, hasNetwork, change } = useShoppingList(name);
  const choosing = useChoosingStore(name);
  const [latest, setLatest] = useState<LatestOnList>();
  const { choice, cost } = listPrices(toBuy.map(({ item }) => item), list?.stores);
  return (
    <div className="page">
      <ShoppingTop cost={cost} budgetLeft={budgetLeft(list, { wholeWeek, store: choice?.store })} choice={choice} choosing={choosing} />
      <main className="shopping-main">
        <BasketBar week={week} {...weeks} toBuy={list && toBuy} />
        {/* The list says itself when it cannot be reached. */}
        {problem && problem !== "unreachable" && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {list ? (
          <ShoppingItems toBuy={toBuy} store={choice?.store} stores={list.stores ?? []} atHome={atHome} onChange={change} onLatest={setLatest}>
            <AboutList week={week} list={list} isDone={toBuy.length + atHome.length === 0} outcome={outcome} hasNetwork={hasNetwork} />
          </ShoppingItems>
        ) : (
          <NoListYet isUnreachable={outcome === "unreachable"} />
        )}
      </main>
      <AboutPrices hasEstimates={cost.estimated > 0} hasPrimat={choice !== undefined} list={list} />
      <div className="week-bottom">
        <Latest latest={ifStillTrue(latest, atHome)} />
        <Tabs shown="list" />
      </div>
    </div>
  );
}
