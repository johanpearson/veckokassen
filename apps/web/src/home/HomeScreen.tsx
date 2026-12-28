import { useEffect, useRef } from "react";
import { Tabs } from "../navigation/Tabs";
import { ClearedWeek } from "../week/ClearedWeek";
import { forgetChosenDay } from "../week/day-to-fill";
import { weekOf } from "../week/iso-week";
import { forgetWeekToFill } from "../week/week-to-fill";
import { useOffers } from "../watching/use-offers";
import { AboutWeek } from "./AboutWeek";
import { EmptyWeek } from "./EmptyWeek";
import { PlannedWeek } from "./PlannedWeek";
import { useHomeWeek } from "./use-home-week";
import { useToday } from "../week/use-today";
import { WeekWarnings } from "./WeekWarnings";

export function HomeScreen() {
  const today = useToday();
  const week = useHomeWeek(weekOf(today));
  const offers = useOffers();
  const cleared = useRef<HTMLDivElement>(null);
  useEffect(forgetChosenDay, []);
  useEffect(forgetWeekToFill, []);
  const about = (
    <>
      <AboutWeek week={week} />
      {/* Checked again when the week is another one or the network is back. */}
      {week.dishes && <WeekWarnings key={[week.isUnreachable, ...week.recipeIds].join()} today={today} />}
    </>
  );
  return (
    <div className="page">
      {week.dishes?.length ? (
        <PlannedWeek week={week} dishes={week.dishes} date={today} about={about} offers={offers} onChange={() => cleared.current?.focus({ preventScroll: true })} />
      ) : (
        <EmptyWeek week={week} today={today} about={about} offers={offers} />
      )}
      <div className="week-bottom">
        <ClearedWeek ref={cleared} week={week} latest={week.latest} />
        <Tabs shown="home" />
      </div>
    </div>
  );
}
