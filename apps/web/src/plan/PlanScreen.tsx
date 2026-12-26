import { useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
import { ExcludeChoices } from "../exclusions/ExcludeChoices";
import { useExclusions } from "../exclusions/use-exclusions";
import { Tabs } from "../navigation/Tabs";
import { firstDayToPlan, nextWeekAfter, weekOf, weekToPlan } from "../week/iso-week";
import { lastShownWeek, rememberWeek } from "../week/last-shown-week";
import { useNewWeek } from "../week/use-new-week";
import { weekUrl } from "../week/week-url";
import { WeekSwitch } from "../week/WeekSwitch";
import { planTexts } from "./plan.texts";
import { PlanStatus } from "./PlanStatus";
import { usePlan } from "./use-plan";

/** The choices for a week, before the recipes are chosen. */
export function PlanScreen() {
  const [today] = useState(() => new Date());
  const weeks = { thisWeek: weekOf(today), nextWeek: nextWeekAfter(today) };
  const [isNext, setIsNext] = useState(() => (Object.values(weeks).find((name) => name === lastShownWeek()) ?? weekToPlan(today)) === weeks.nextWeek);
  const week = isNext ? weeks.nextWeek : weeks.thisWeek;
  const firstDay = firstDayToPlan({ week, today });
  const daysLeft = 8 - firstDay;
  const choices = usePlan(week);
  const { plan, problem } = choices;
  const exclusions = useExclusions();
  useNewWeek(weeks.thisWeek);
  const showWeek = (name: string) => {
    rememberWeek(name);
    setIsNext(name === weeks.nextWeek);
  };
  const isUnreachable = problem === "unreachable" || exclusions.problem === "unreachable";
  return (
    <Page title={planTexts.title({ name: week }, plan && { dinners: Math.min(plan.dinners, daysLeft) })} intro={plan?.isFromEarlierWeek && planTexts.isFilledIn} link={<a href={import.meta.env.BASE_URL}>{planTexts.home}</a>} tabs={<Tabs shown="home" />}>
      <WeekSwitch {...weeks} shown={week} onChange={showWeek} />
      <p className="support">{planTexts.daysLeft(firstDay)}</p>
      <PlanStatus key={week} {...choices} daysLeft={daysLeft} />
      <ExcludeChoices {...exclusions} {...weeks} />
      {isUnreachable && <RetryButton className="text-button" />}
      <a className="main-button" href={weekUrl(week)}>
        {planTexts.findRecipes}
      </a>
    </Page>
  );
}
