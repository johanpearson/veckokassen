import { useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { PlainPage } from "../design/PlainPage";
import { ExcludeChoices } from "../exclusions/ExcludeChoices";
import { useExclusions } from "../exclusions/use-exclusions";
import { familyUrl } from "../family/family-url";
import { Tabs } from "../navigation/Tabs";
import { nextWeekAfter, weekOf } from "../week/iso-week";
import { useNewWeek } from "../week/use-new-week";
import { usualWeek } from "../week/week-plan";
import { planTexts } from "./plan.texts";
import { PlanStatus } from "./PlanStatus";
import { usePlan } from "./use-plan";
import { WeekChoices } from "./WeekChoices";

const texts = planTexts.usual;

/** What the household usually chooses, and what it never eats. */
export function UsualScreen() {
  const [today] = useState(() => new Date());
  const weeks = { thisWeek: weekOf(today), nextWeek: nextWeekAfter(today) };
  const { change, ...choices } = usePlan(usualWeek);
  const exclusions = useExclusions();
  useNewWeek(weeks.thisWeek);
  const isUnreachable = choices.problem === "unreachable" || exclusions.problem === "unreachable";
  return (
    <PlainPage title={texts.title} back={{ href: familyUrl, name: texts.family }} tabs={<Tabs shown="family" />}>
      <p>{texts.intro}</p>
      <PlanStatus {...choices}>{(plan) => <WeekChoices plan={plan} mostDinners={7} onChange={change} />}</PlanStatus>
      <ExcludeChoices {...exclusions} {...weeks} />
      {isUnreachable && <RetryButton className="text-button" />}
    </PlainPage>
  );
}
