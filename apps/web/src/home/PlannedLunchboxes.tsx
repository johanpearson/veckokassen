import { LunchboxChoices } from "../week/LunchboxChoices";
import { WeekProblem } from "../week/WeekProblem";
import { homeTexts } from "./home.texts";
import { lunchboxDishes } from "./lunchbox-dishes";
import "./PlannedLunchboxes.css";
import type { HomeWeek } from "./use-home-week";

/** How many lunch boxes each dish gets this week. The app does not know which are eaten. */
export function PlannedLunchboxes({ week: { lunchboxes } }: { week: HomeWeek }) {
  const { wanted, dishes, hasFailed, choose } = lunchboxes;
  if (wanted === 0) return null;
  return (
    <section className="surface-milk lunchboxes planned-lunchboxes" aria-label={homeTexts.lunchboxes}>
      <LunchboxChoices title={homeTexts.lunchboxes} wanted={wanted} dishes={lunchboxDishes(dishes)} recipes={dishes} onChoose={choose} />
      <WeekProblem problem={hasFailed ? "failed" : undefined} />
      <p className="support">{homeTexts.onlyPlanned}</p>
    </section>
  );
}
