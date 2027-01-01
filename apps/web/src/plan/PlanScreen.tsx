import { useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { firstDayToPlan, nextWeekAfter, weekOf, weekToPlan } from "../week/iso-week";
import { lastShownWeek, rememberWeek } from "../week/last-shown-week";
import { useNewWeek } from "../week/use-new-week";
import { askToFill } from "../week/week-to-fill";
import { weekUrl } from "../week/week-url";
import { WeekSwitch } from "../week/WeekSwitch";
import { ChangeForWeek } from "./ChangeForWeek";
import { planTexts } from "./plan.texts";
import { PlanStatus } from "./PlanStatus";
import { usePlan } from "./use-plan";
import "./PlanScreen.css";

/** The choices for a week, before the recipes are chosen. */
export function PlanScreen() {
  const [today] = useState(() => new Date());
  const weeks = { thisWeek: weekOf(today), nextWeek: nextWeekAfter(today) };
  const [isNext, setIsNext] = useState(() => (Object.values(weeks).find((name) => name === lastShownWeek()) ?? weekToPlan(today)) === weeks.nextWeek);
  const week = isNext ? weeks.nextWeek : weeks.thisWeek;
  const firstDay = firstDayToPlan({ week, today });
  const { change, ...choices } = usePlan(week);
  useNewWeek(weeks.thisWeek);
  const showWeek = (name: string) => {
    rememberWeek(name);
    setIsNext(name === weeks.nextWeek);
  };
  return (
    <PlainPage title={planTexts.title} back={{ href: import.meta.env.BASE_URL, name: planTexts.home }} tabs={<Tabs shown="home" />}>
      <WeekSwitch {...weeks} shown={week} onChange={showWeek} />
      <p className="support">{planTexts.daysLeft(firstDay)}</p>
      <PlanStatus key={week} {...choices}>
        {(plan) => <ChangeForWeek plan={plan} firstDay={firstDay} onChange={change} />}
      </PlanStatus>
      {choices.problem === "unreachable" && <RetryButton className="text-button" />}
      {/* The choices would move it, and then a press at that moment is lost. */}
      {(choices.plan || choices.problem) && (
        <a className="main-button find-recipes" href={weekUrl(week)} onClick={() => askToFill(week)}>
          {planTexts.findRecipes}
        </a>
      )}
    </PlainPage>
  );
}
