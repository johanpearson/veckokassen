import type { ReactNode } from "react";
import { Sources } from "../shopping/Sources";
import { WatchedOffers } from "../watching/WatchedOffers";
import type { StoreOffers } from "../watching/store-offers";
import { daysSinceMonday, nextWeekAfter } from "../week/iso-week";
import { rememberWeek } from "../week/last-shown-week";
import { weekTexts } from "../week/week.texts";
import { planUrl } from "../week/week-url";
import { ChangeWeek } from "./ChangeWeek";
import { DayRow } from "./DayRow";
import { DishMenu } from "./DishMenu";
import { EmptyDayMenu } from "./EmptyDayMenu";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import { icons } from "./icons";
import { LeftToBuy } from "./LeftToBuy";
import { TodayTop } from "./TodayTop";
import type { HomeWeek } from "./use-home-week";

interface PlannedWeekProps {
  week: HomeWeek;
  dishes: readonly HomeDish[];
  date: Date;
  about: ReactNode;
  /** On what the household watches. */
  offers: readonly StoreOffers[];
  /** What was pressed can disappear, so the focus must go somewhere else. */
  onChange: () => void;
}

export function PlannedWeek({ week, dishes, date, about, offers, onChange }: PlannedWeekProps) {
  const today = daysSinceMonday(date) + 1;
  const menu = { week, onChange, className: "day-row" };
  const rowFor = (name: string, dish: HomeDish) => (
    <li key={dish.id}>
      <DishMenu {...menu} dish={dish} today={today}>
        <DayRow name={name} dish={dish} title={dish.title} text={homeTexts.facts(dish)} icon={icons.more} />
      </DishMenu>
    </li>
  );
  const daysLeft = weekTexts.days.map((name, index) => ({ name, day: index + 1 })).filter(({ day }) => day > today);
  return (
    <>
      <TodayTop week={week} date={date} today={today} onChange={onChange} />
      <main className="content home">
        <LeftToBuy week={week} />
        {about}
        <div className="home-heading">
          <h2>{homeTexts.rest}</h2>
          <ChangeWeek week={week} onClear={onChange} />
        </div>
        {daysLeft.length === 0 && <p>{homeTexts.lastDay}</p>}
        <ul className="day-list">
          {daysLeft.map(({ name, day }) => {
            const dish = dishes.find((each) => each.day === day);
            if (dish) return rowFor(name, dish);
            return (
              <li key={name}>
                <EmptyDayMenu {...menu} day={day}>
                  <DayRow name={name} title={homeTexts.noDinner} text={homeTexts.add} icon={icons.plus} />
                </EmptyDayMenu>
              </li>
            );
          })}
          {dishes.filter(({ day }) => day === null).map((dish) => rowFor(homeTexts.withoutDay, dish))}
        </ul>
        <WatchedOffers offers={offers} />
        <a className="outline-button" href={planUrl} onClick={() => rememberWeek(nextWeekAfter(date))}>
          {homeTexts.planNext}
        </a>
        <Sources hasPrimat={week.hasStorePrices || offers.length > 0} list={week.list} />
      </main>
    </>
  );
}
