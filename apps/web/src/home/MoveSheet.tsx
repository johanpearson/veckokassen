import type { RefObject } from "react";
import { weekTexts } from "../week/week.texts";
import { DaysSheet } from "./DaysSheet";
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
  const days = weekTexts.fullDays
    .map((name, index) => ({ name, day: index + 1 }))
    .filter(({ day }) => day >= today && day !== dish.day)
    .map(({ name, day }) => ({ name, about: homeTexts.moveResult(week.dishes?.find((other) => other.day === day)), move: () => week.move(dish, day) }));
  return <DaysSheet ref={ref} days={days} onChange={onChange} />;
}
