import { Tabs } from "../navigation/Tabs";
import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import { AboutList } from "./AboutList";
import { AboutPrices } from "./AboutPrices";
import { budgetLeft } from "./budget-left";
import { CorrectPrice } from "./CorrectPrice";
import { NoListYet } from "./NoListYet";
import { ShoppingItems } from "./ShoppingItems";
import { ShoppingTop } from "./ShoppingTop";
import { listPrices } from "./store-choice";
import { useChoosingStore } from "./use-choosing-store";
import { Sources } from "./Sources";
import { useShoppingList } from "./use-shopping-list";

/** Always made from the week's recipes, so it follows when they change. */
export function ShoppingScreen({ week }: { week: Week }) {
  const { name, problem } = week;
  const { list, toBuy, atHome, wholeWeek, outcome, hasNetwork, change } = useShoppingList(name);
  const choosing = useChoosingStore(name);
  const items = toBuy.map(({ item }) => item);
  const { choice, cost } = listPrices(items, list?.stores);
  return (
    <div className="page">
      <ShoppingTop week={week} cost={cost} budgetLeft={budgetLeft(list, { wholeWeek, store: choice?.store })} choice={choice} choosing={choosing} />
      <main className="shopping-main">
        {/* The list says itself when it cannot be reached. */}
        {problem && problem !== "unreachable" && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {list ? (
          <ShoppingItems toBuy={toBuy} store={choice?.store} atHome={atHome} onChange={change}>
            <AboutList week={week} list={list} isDone={toBuy.length + atHome.length === 0} outcome={outcome} hasNetwork={hasNetwork} />
          </ShoppingItems>
        ) : (
          <NoListYet isUnreachable={outcome === "unreachable"} />
        )}
        <CorrectPrice items={items} choice={choice} list={list} />
        <Sources hasPrimat={choice !== undefined} list={list} />
      </main>
      <AboutPrices cost={cost} atHome={atHome} />
      <Tabs shown="list" />
    </div>
  );
}
