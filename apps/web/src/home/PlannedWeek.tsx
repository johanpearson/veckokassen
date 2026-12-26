import type { ReactNode } from "react";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { nextWeekAfter } from "../week/iso-week";
import { rememberWeek } from "../week/last-shown-week";
import { weekTexts } from "../week/week.texts";
import { planUrl, weekUrl } from "../week/week-url";
import { ChangeWeek } from "./ChangeWeek";
import { DayRow } from "./DayRow";
import { homeTexts } from "./home.texts";
import { HomeTop } from "./HomeTop";
import { LeftToBuy } from "./LeftToBuy";
import type { HomeWeek } from "./use-home-week";

interface PlannedWeekProps {
  week: HomeWeek;
  /** Fills the days from Monday, in this order. */
  dishes: readonly SavedRecipe[];
  today: Date;
  about: ReactNode;
  onClear: () => void;
}

export function PlannedWeek({ week, dishes, today, about, onClear }: PlannedWeekProps) {
  const day = (today.getDay() + 6) % 7;
  const dish = dishes[day];
  const daysLeft = weekTexts.days.slice(day + 1);
  return (
    <>
      <HomeTop label={homeTexts.today(today)} title={dish?.title ?? homeTexts.noDinnerToday} plate={dish && plateOf(dish)}>
        {dish && (
          <>
            <p>{weekTexts.facts({ recipe: dish, lunchboxes: undefined, price: undefined })}</p>
            <a href={`${weekUrl(week.name)}/${dish.id}`}>{homeTexts.showRecipe}</a>
          </>
        )}
      </HomeTop>
      <main className="content home">
        <LeftToBuy week={week} />
        {about}
        <div className="home-heading">
          <h2>{homeTexts.rest}</h2>
          <ChangeWeek week={week} onClear={onClear} />
        </div>
        {daysLeft.length === 0 && <p>{homeTexts.lastDay}</p>}
        <ul className="day-list">
          {daysLeft.map((name, index) => (
            <DayRow key={name} name={name} dish={dishes[day + 1 + index]} week={week.name} />
          ))}
        </ul>
        <a className="outline-button" href={planUrl} onClick={() => rememberWeek(nextWeekAfter(today))}>
          {homeTexts.planNext}
        </a>
      </main>
    </>
  );
}
