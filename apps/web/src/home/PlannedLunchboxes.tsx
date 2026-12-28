import { LunchboxChoices } from "../week/LunchboxChoices";
import { dishesIn } from "../week/week-lunchboxes";
import { WeekProblem } from "../week/WeekProblem";
import { homeTexts } from "./home.texts";
import "./PlannedLunchboxes.css";
import type { HomeWeek } from "./use-home-week";

/** How many lunch boxes each dish gets this week. The app does not know which are eaten. */
export function PlannedLunchboxes({ week: { recipeIds, lunchboxes } }: { week: HomeWeek }) {
  const { wanted, dishes, hasFailed, choose } = lunchboxes;
  if (wanted === 0) return null;
  const chosen = dishes.map(({ id, lunchboxes: count }) => ({ id, chosen: count, isSuitable: false }));
  return (
    <section className="surface-milk lunchboxes planned-lunchboxes" aria-label={homeTexts.lunchboxes}>
      <LunchboxChoices title={homeTexts.lunchboxes} wanted={wanted} dishes={dishesIn({ recipeIds, dishes: chosen }, dishes)} recipes={dishes} onChoose={choose} />
      <WeekProblem problem={hasFailed ? "failed" : undefined} />
      <p className="support">{homeTexts.onlyPlanned}</p>
    </section>
  );
}
