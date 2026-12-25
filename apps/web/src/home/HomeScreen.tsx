import { useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { SignOutButton } from "../account/SignOutButton";
import { Page } from "../design/Page";
import { checkUrl } from "../check/check-url";
import { ExcludeChoices } from "../exclusions/ExcludeChoices";
import { useExclusions } from "../exclusions/use-exclusions";
import { familyUrl } from "../family/family-url";
import { recipesUrl } from "../recipes/recipes-url";
import { storesUrl } from "../stores/stores-url";
import { nextWeekAfter, weekOf } from "../week/iso-week";
import { lastShownWeek, rememberWeek } from "../week/last-shown-week";
import { useNewWeek } from "../week/use-new-week";
import { weekUrl } from "../week/week-url";
import { WeekSwitch } from "../week/WeekSwitch";
import { homeTexts } from "./home.texts";
import { HomePlan } from "./HomePlan";
import { HouseholdStatus, type ShownHousehold } from "./HouseholdStatus";
import { usePlan } from "./use-plan";

export function HomeScreen({ household }: { household: ShownHousehold }) {
  const [today] = useState(() => new Date());
  const weeks = { thisWeek: weekOf(today), nextWeek: nextWeekAfter(today) };
  const [isNext, setIsNext] = useState(() => lastShownWeek() === weeks.nextWeek);
  const week = isNext ? weeks.nextWeek : weeks.thisWeek;
  const choices = usePlan(week);
  const { plan, problem } = choices;
  const exclusions = useExclusions();
  useNewWeek(weeks.thisWeek);
  const showWeek = (name: string) => {
    rememberWeek(name);
    setIsNext(name === weeks.nextWeek);
  };
  const isUnreachable = problem === "unreachable" || exclusions.problem === "unreachable" || household.kind === "unreachable";
  return (
    <Page title={homeTexts.title({ name: week }, plan)} intro={plan?.isFromEarlierWeek && homeTexts.isFilledIn} link={<a href={recipesUrl}>{homeTexts.ourRecipes}</a>}>
      <WeekSwitch {...weeks} shown={week} onChange={showWeek} />
      <HomePlan {...choices} />
      <ExcludeChoices {...exclusions} {...weeks} />
      <p className="support">{homeTexts.notBuiltYet}</p>
      <HouseholdStatus household={household} />
      <a className="source" href={familyUrl}>
        {homeTexts.family}
      </a>
      <a className="source" href={storesUrl}>
        {homeTexts.stores}
      </a>
      {isUnreachable && <RetryButton className="text-button" />}
      <a className="source" href={checkUrl}>
        {homeTexts.check}
      </a>
      <p className="support">{homeTexts.version(import.meta.env.VITE_COMMIT)}</p>
      <SignOutButton />
      <a className="main-button" href={weekUrl(week)}>
        {homeTexts.findRecipes}
      </a>
    </Page>
  );
}
