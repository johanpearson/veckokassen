import { useEffect, useRef, useState } from "react";
import { Toast } from "../components/Toast";
import { Tabs } from "../navigation/Tabs";
import { Scan } from "../scanning/Scan";
import { Tell } from "../telling/Tell";
import type { Week } from "../week/use-week";
import type { Weeks } from "../week/WeekSwitch";
import { forgetWeekToFill } from "../week/week-to-fill";
import { AboutList } from "./AboutList";
import { AboutOwnList } from "./AboutOwnList";
import { AboutPrices } from "./AboutPrices";
import { AddField } from "./AddField";
import { BasketBar } from "./BasketBar";
import { ifStillTrue, type LatestOnList } from "./latest-on-list";
import { ListTabs } from "./ListTabs";
import { MatBasket } from "./MatBasket";
import { MatTop } from "./MatTop";
import { OwnListTop } from "./OwnListTop";
import { Refused } from "./Refused";
import { ShoppingItems } from "./ShoppingItems";
import { shoppingTexts } from "./shopping.texts";
import { listPrices } from "./store-choice";
import { useListActions } from "./use-list-actions";
import { useOwnLists } from "./use-own-lists";
import { useShoppingList } from "./use-shopping-list";

/** Mat is always made from the week's recipes, so it follows when they change. The other lists only have what the household has written. */
export function ShoppingScreen({ week, ...weeks }: Weeks & { week: Week }) {
  useEffect(forgetWeekToFill, []);
  const { lists, shown } = useOwnLists();
  const { list, toBuy, atHome, toAsk, wholeWeek, outcome, hasNetwork, codes, move, keepAsked, add, rowFor, remember, changeList } = useShoppingList(week.name, shown);
  const [latest, setLatest] = useState<LatestOnList>();
  const latestRef = useRef<HTMLDivElement>(null);
  const { tabRef, show, make, remove } = useListActions({ change: changeList, onLatest: setLatest });
  const { choice, cost, prices } = listPrices(toBuy.map(({ item }) => item), list);
  const isEmpty = toBuy.length + atHome.length === 0;
  const about = { list, isDone: isEmpty, outcome, hasNetwork };
  const addWare = (text: string) => {
    add(text);
    setLatest({ text: shoppingTexts.added(text) });
  };
  const sayTold = (text: string) => {
    setLatest({ text });
    latestRef.current?.focus();
  };
  const tell = <Tell listId={shown?.id} onTold={sayTold} />;
  return (
    <div className="page">
      {shown ? (
        <OwnListTop list={shown} count={toBuy.length} onRename={(name) => changeList({ id: shown.id, name })} onRemove={() => remove(shown, isEmpty)} />
      ) : (
        <MatTop week={week.name} list={list} wholeWeek={wholeWeek} cost={cost} choice={choice} store={prices.store} />
      )}
      <main className="shopping-main">
        <ListTabs lists={lists} shown={shown} tabRef={tabRef} onShow={show} onMake={make} />
        {shown ? (
          <BasketBar toBuy={toBuy} isKnown>
            {tell}
          </BasketBar>
        ) : (
          <MatBasket week={week} {...weeks} toBuy={toBuy} isKnown={list !== undefined}>
            {tell}
          </MatBasket>
        )}
        <ShoppingItems key={shown?.id} toBuy={toBuy} {...prices} atHome={atHome} toAsk={toAsk} onAsked={keepAsked} onMove={move} onLatest={setLatest}>
          <Refused outcome={outcome} />
          {shown ? <AboutOwnList {...about} /> : <AboutList week={week} {...about} />}
        </ShoppingItems>
      </main>
      {!shown && <AboutPrices hasEstimates={cost.estimated > 0} hasPrimat={choice !== undefined} list={list} />}
      <div className="week-bottom">
        <Toast ref={latestRef} latest={ifStillTrue(latest, toBuy)} onClose={() => setLatest(undefined)} />
        <AddField onAdd={addWare}>
          <Scan rows={{ toBuy, atHome }} store={prices.store} codes={codes} onMove={move} rowFor={rowFor} onRemember={remember} onOpen={() => setLatest(undefined)}>
            <Refused outcome={outcome} />
          </Scan>
        </AddField>
        <Tabs shown="list" />
      </div>
    </div>
  );
}
