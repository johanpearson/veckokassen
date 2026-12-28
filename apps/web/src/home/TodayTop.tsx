import { plateOf } from "../recipes/plate-of";
import { weekUrl } from "../week/week-url";
import { DishMenu } from "./DishMenu";
import { EmptyDayMenu } from "./EmptyDayMenu";
import { homeTexts } from "./home.texts";
import { HomeTop } from "./HomeTop";
import { icons } from "./icons";
import { MissingTonight } from "./MissingTonight";
import type { HomeWeek } from "./use-home-week";

interface TodayTopProps {
  week: HomeWeek;
  date: Date;
  /** 1 is Monday. */
  today: number;
  onChange: () => void;
}

/** Tonight's dinner, or a way to add one. */
export function TodayTop({ week, date, today, onChange }: TodayTopProps) {
  const dish = week.dishes?.find(({ day }) => day === today);
  if (!dish) {
    return (
      <HomeTop label={homeTexts.today(date)} title={homeTexts.noDinnerToday}>
        <EmptyDayMenu week={week} day={today} onChange={onChange} className="top-button">
          {homeTexts.add}
        </EmptyDayMenu>
      </HomeTop>
    );
  }
  return (
    <HomeTop label={homeTexts.today(date)} title={dish.title} plate={plateOf(dish)}>
      <p>{homeTexts.facts(dish)}</p>
      <div className="top-buttons">
        <a className="top-button" href={`${weekUrl(week.name)}/${dish.id}`}>
          {homeTexts.showRecipe}
        </a>
        <DishMenu week={week} dish={dish} today={today} onChange={onChange} className="top-more" label={homeTexts.changeDish(dish)}>
          <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
            <path d={icons.more} />
          </svg>
        </DishMenu>
      </div>
      <MissingTonight week={week} dish={dish} />
    </HomeTop>
  );
}
