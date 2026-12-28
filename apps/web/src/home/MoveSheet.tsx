import type { RefObject } from "react";
import { Sheet } from "../components/Sheet";
import { weekTexts } from "../week/week.texts";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import type { HomeWeek } from "./use-home-week";

interface MoveSheetProps {
  ref: RefObject<HTMLDialogElement | null>;
  week: HomeWeek;
  dish: HomeDish;
  /** 1 is Monday. */
  today: number;
  onChange: () => void;
}

/** The other days that are left, and what happens to a dish that is there already. */
export function MoveSheet({ ref, week, dish, today, onChange }: MoveSheetProps) {
  const days = weekTexts.fullDays.map((name, index) => ({ name, day: index + 1 })).filter(({ day }) => day >= today && day !== dish.day);
  const move = (day: number) => {
    ref.current?.close();
    onChange();
    void week.move(dish, day);
  };
  return (
    <Sheet ref={ref} title={homeTexts.moveTo}>
      <ul>
        {days.map(({ name, day }) => (
          <li key={day}>
            <button type="button" className="two-lines" onClick={() => move(day)}>
              {name} <span className="support">{homeTexts.moveResult(week.dishes?.find((other) => other.day === day))}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
