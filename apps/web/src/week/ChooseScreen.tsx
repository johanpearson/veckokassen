import { useEffect, useRef } from "react";
import { recall } from "../navigation/memory";
import { goTo } from "../navigation/navigation";
import { Tabs } from "../navigation/Tabs";
import { LoadedRecipes } from "../recipes/LoadedRecipes";
import { allRecipes } from "../recipes/saved-recipes";
import { ChoosableRecipes } from "./ChoosableRecipes";
import { ClearedWeek } from "./ClearedWeek";
import { ClearWeek } from "./ClearWeek";
import { rememberWeek } from "./last-shown-week";
import { LackingDish } from "./LackingDish";
import { NotUsedUp } from "./NotUsedUp";
import { RemovedRecipes } from "./RemovedRecipes";
import { useNewWeek } from "./use-new-week";
import { TypeCounts } from "./TypeCounts";
import type { Week } from "./use-week";
import { WeekLunchboxes } from "./WeekLunchboxes";
import { WeekProblem } from "./WeekProblem";
import { WeekRow } from "./WeekRow";
import { type Weeks, WeekSwitch } from "./WeekSwitch";
import { weekTexts } from "./week.texts";
import { showMat } from "../shopping/phone-list";
import { planUrl, shoppingUrl, weekUrl } from "./week-url";

export function ChooseScreen({ week, ...weeks }: Weeks & { week: Week }) {
  const cleared = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLElement>(null);
  useNewWeek(weeks.thisWeek);
  // The other week is a new screen, but the person is still choosing between them.
  useEffect(() => {
    if (recall<{ isSwitched: boolean }>().isSwitched) top.current?.querySelector<HTMLInputElement>(":checked")?.focus({ preventScroll: true });
  }, []);
  useEffect(() => rememberWeek(week.name), [week.name]);
  return (
    <div className="page">
      <header ref={top} className="choose-top">
        <div className="choose-title">
          <h1 className="recipe-title">{weekTexts.title(week)}</h1>
          <a href={planUrl}>{weekTexts.toPlan}</a>
        </div>
        <WeekSwitch {...weeks} shown={week.name} onChange={(name) => goTo({ path: weekUrl(name), memory: { isSwitched: true }, isReplacing: true })} />
      </header>
      <main className="choose-main">
        <LoadedRecipes list={allRecipes}>
          {(recipes, status, reload) => (
            <>
              <div className="week-top">
                <WeekRow recipes={recipes} week={week} />
                {week.plan && <TypeCounts recipes={recipes.filter(({ id }) => week.recipeIds.includes(id))} frequencies={week.plan} />}
              </div>
              <NotUsedUp week={week} recipes={recipes} />
              <RemovedRecipes key={week.name} week={week.name} />
              <LackingDish week={week} recipes={recipes} />
              <ChoosableRecipes recipes={recipes} status={status} week={week} reload={reload} />
              <WeekLunchboxes week={week} recipes={recipes} />
              <ClearWeek week={week} onPress={() => cleared.current?.focus({ preventScroll: true })} />
            </>
          )}
        </LoadedRecipes>
      </main>
      <div className="week-bottom">
        <ClearedWeek ref={cleared} week={week} />
        <footer className="week-bar">
          <output>{week.plan && weekTexts.count(week.recipeIds, week.plan.dinners)}</output>
          <a href={shoppingUrl(week.name)} onClick={showMat}>
            {weekTexts.toShoppingList}
          </a>
          <WeekProblem problem={week.problem} />
        </footer>
        <Tabs shown="home" />
      </div>
    </div>
  );
}
