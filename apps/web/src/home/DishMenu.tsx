import { type ReactNode, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { weekUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import { MoveSheet } from "./MoveSheet";
import type { HomeWeek } from "./use-home-week";

interface DishMenuProps {
  week: HomeWeek;
  dish: HomeDish;
  /** 1 is Monday. */
  today: number;
  /** The row can disappear, so the focus must go somewhere else. */
  onChange: () => void;
  className: string;
  label?: string;
  children: ReactNode;
}

/** A button that opens what can be done with a dish: see the recipe, swap it in the suggestions, move it or take it away. */
export function DishMenu({ week, dish, today, onChange, className, label, children }: DishMenuProps) {
  const choices = useRef<HTMLDialogElement>(null);
  const targets = useRef<HTMLDialogElement>(null);
  const chooseDay = () => {
    choices.current?.close();
    targets.current?.showModal();
  };
  const isLastDay = today === 7 && dish.day === today;
  const remove = () => {
    choices.current?.close();
    onChange();
    void week.remove(dish);
  };
  return (
    <>
      <button type="button" className={className} aria-label={label} aria-haspopup="dialog" onClick={() => choices.current?.showModal()}>
        {children}
      </button>
      <Sheet ref={choices} title={homeTexts.dishOn(dish)}>
        <ul>
          <li>
            <a href={`${weekUrl(week.name)}/${dish.id}`}>{homeTexts.showRecipe}</a>
          </li>
          <li>
            <a href={weekUrl(week.name)}>{homeTexts.swap}</a>
          </li>
          {!isLastDay && (
            <li>
              <button type="button" onClick={chooseDay}>
                {homeTexts.move}
              </button>
            </li>
          )}
          <li>
            <button type="button" onClick={remove}>
              {homeTexts.remove}
            </button>
          </li>
        </ul>
      </Sheet>
      <MoveSheet ref={targets} week={week} dish={dish} today={today} onChange={onChange} />
    </>
  );
}
