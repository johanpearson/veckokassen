import type { ReactNode } from "react";
import { Carousel } from "../components/Carousel";
import { LeftOnHome } from "../guide/LeftOnHome";
import { Sources } from "../shopping/Sources";
import { WatchedOffers } from "../watching/WatchedOffers";
import type { StoreOffers } from "../watching/store-offers";
import { daysSinceMonday, nextWeekAfter } from "../week/iso-week";
import { rememberWeek } from "../week/last-shown-week";
import { weekTexts } from "../week/week.texts";
import { planUrl } from "../week/week-url";
import { ChangeWeek } from "./ChangeWeek";
import { DayCard } from "./DayCard";
import { DishMenu } from "./DishMenu";
import { EmptyDayMenu } from "./EmptyDayMenu";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import { LeftToBuy } from "./LeftToBuy";
import { PlannedLunchboxes } from "./PlannedLunchboxes";
import { TodayTop } from "./TodayTop";
import type { HomeWeek } from "./use-home-week";
import { Yesterday } from "./Yesterday";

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
  const menu = { week, onChange, className: "surface-milk day-card" };
  const cardFor = (name: string, dish: HomeDish) => (
    <li key={dish.id}>
      <DishMenu {...menu} dish={dish} today={today}>
        <DayCard name={name} dish={dish} />
      </DishMenu>
    </li>
  );
  const daysLeft = weekTexts.days.map((name, index) => ({ name, day: index + 1 })).filter(({ day }) => day > today);
  return (
    <>
      <TodayTop week={week} date={date} today={today} onChange={onChange} />
      <main className="content home">
        <Yesterday week={week} today={today} nextWeek={nextWeekAfter(date)} onChange={onChange} />
        <LeftToBuy week={week} />
        {about}
        <LeftOnHome />
        <Carousel title={homeTexts.rest} heading="h2" action={<ChangeWeek week={week} onClear={onChange} />}>
          {daysLeft.map(({ name, day }) => {
            const dish = dishes.find((each) => each.day === day);
            if (dish) return cardFor(name, dish);
            return (
              <li key={name}>
                <EmptyDayMenu {...menu} day={day}>
                  <DayCard name={name} />
                </EmptyDayMenu>
              </li>
            );
          })}
          {dishes.filter(({ day }) => day === null).map((dish) => cardFor(homeTexts.withoutDay, dish))}
        </Carousel>
        {daysLeft.length === 0 && <p>{homeTexts.lastDay}</p>}
        <PlannedLunchboxes week={week} />
        <WatchedOffers offers={offers} />
        <a className="outline-button" href={planUrl} onClick={() => rememberWeek(nextWeekAfter(date))}>
          {homeTexts.planNext}
        </a>
        <Sources hasPrimat={week.hasStorePrices || offers.length > 0} list={week.list} />
      </main>
    </>
  );
}
