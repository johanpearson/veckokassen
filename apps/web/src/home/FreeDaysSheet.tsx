import type { RefObject } from "react";
import { weekTexts } from "../week/week.texts";
import { DaysSheet } from "./DaysSheet";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import type { YesterdayProps } from "./Yesterday";
import { yesterdayTexts } from "./yesterday.texts";

interface FreeDaysSheetProps extends YesterdayProps {
  ref: RefObject<HTMLDialogElement | null>;
  dish: HomeDish;
}

/** The days without a dinner that are left, or next week when there are none. */
export function FreeDaysSheet({ ref, dish, week, today, nextWeek, onChange }: FreeDaysSheetProps) {
  const free = weekTexts.fullDays
    .map((name, index) => ({ name, day: index + 1 }))
    .filter(({ day }) => day >= today && !week.dishes?.some((other) => other.day === day))
    .map(({ name, day }) => ({ name, about: homeTexts.moveResult(undefined), move: () => week.moveToFree(dish, day) }));
  const inNextWeek = { name: weekTexts.nextWeek, about: yesterdayTexts.firstFree, move: () => week.moveToNext(dish, nextWeek) };
  return <DaysSheet ref={ref} days={free.length > 0 ? free : [inNextWeek]} onChange={onChange} />;
}
