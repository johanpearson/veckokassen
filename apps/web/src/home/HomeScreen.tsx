import { useRef } from "react";
import { Tabs } from "../navigation/Tabs";
import { ClearedWeek } from "../week/ClearedWeek";
import { weekOf } from "../week/iso-week";
import { AboutWeek } from "./AboutWeek";
import { EmptyWeek } from "./EmptyWeek";
import { PlannedWeek } from "./PlannedWeek";
import { useHomeWeek } from "./use-home-week";
import { useToday } from "./use-today";
import { WeekWarnings } from "./WeekWarnings";

export function HomeScreen() {
  const today = useToday();
  const week = useHomeWeek(weekOf(today));
  const cleared = useRef<HTMLDivElement>(null);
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
        <PlannedWeek week={week} dishes={week.dishes} today={today} about={about} onClear={() => cleared.current?.focus({ preventScroll: true })} />
      ) : (
        <EmptyWeek week={week} about={about} />
      )}
      <div className="week-bottom">
        <ClearedWeek ref={cleared} week={week} />
        <Tabs shown="home" />
      </div>
    </div>
  );
}
