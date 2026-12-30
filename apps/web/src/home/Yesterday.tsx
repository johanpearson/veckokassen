import { useRef, useSyncExternalStore } from "react";
import { QuestionCard } from "../components/QuestionCard";
import { keepEaten, listenToPhoneList, phoneList } from "../shopping/phone-list";
import { FreeDaysSheet } from "./FreeDaysSheet";
import type { HomeWeek } from "./use-home-week";
import { yesterdayTexts } from "./yesterday.texts";

export interface YesterdayProps {
  week: HomeWeek;
  /** 1 is Monday. */
  today: number;
  /** "2021-W01" */
  nextWeek: string;
  /** The question disappears, so the focus must go somewhere else. */
  onChange: () => void;
}

/** The day after a dinner that was not made, it can get a new day. Not on Mondays, since the phone does not have the week before. */
export function Yesterday({ week, today, nextWeek, onChange }: YesterdayProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const { eatenDish } = useSyncExternalStore(listenToPhoneList, phoneList);
  const dish = week.dishes?.find(({ day }) => day === today - 1);
  const key = [week.name, today - 1, dish?.id].join(" ");
  if (!dish || key === eatenDish) return null;
  const close = () => {
    onChange();
    keepEaten(key);
  };
  return (
    <QuestionCard label={yesterdayTexts.title} question={yesterdayTexts.ask(dish)}>
      <button type="button" className="text-button" onClick={close}>
        {yesterdayTexts.eaten}
      </button>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {yesterdayTexts.move}
      </button>
      <FreeDaysSheet ref={sheet} dish={dish} week={week} today={today} nextWeek={nextWeek} onChange={onChange} />
    </QuestionCard>
  );
}
