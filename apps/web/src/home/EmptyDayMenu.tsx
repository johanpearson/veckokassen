import { type ReactNode, useRef } from "react";
import { Sheet } from "../components/Sheet";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { chooseFor } from "../week/day-to-fill";
import { weekTexts } from "../week/week.texts";
import { weekUrl } from "../week/week-url";
import { DayRow } from "./DayRow";
import { homeTexts } from "./home.texts";
import { useDaySuggestions } from "./use-day-suggestions";
import type { HomeWeek } from "./use-home-week";

interface EmptyDayMenuProps {
  week: HomeWeek;
  /** 1 is Monday. */
  day: number;
  /** The row becomes another one, so the focus must go somewhere else. */
  onChange: () => void;
  className: string;
  children: ReactNode;
}

/** A button that opens some recipes for the day, and the way to all the others. */
export function EmptyDayMenu({ week, day, onChange, className, children }: EmptyDayMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const { recipes, load } = useDaySuggestions(week.name);
  const open = () => {
    load();
    sheet.current?.showModal();
  };
  const add = (recipe: SavedRecipe) => {
    sheet.current?.close();
    onChange();
    void week.add(recipe, day);
  };
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={open}>
        {children}
      </button>
      <Sheet ref={sheet} title={homeTexts.dinnerOn(day)}>
        <output>{recipes ? recipes === "unreachable" && homeTexts.noSuggestions : weekTexts.suggesting}</output>
        <ul>
          {recipes &&
            recipes !== "unreachable" &&
            recipes.map((recipe) => (
              <li key={recipe.id}>
                <button type="button" className="recipe-row" onClick={() => add(recipe)}>
                  <DayRow dish={recipe} title={recipe.title} text={homeTexts.facts(recipe)} />
                </button>
              </li>
            ))}
          <li>
            <a href={weekUrl(week.name)} onClick={() => chooseFor(week.name, day)}>
              {weekTexts.showAll}
            </a>
          </li>
        </ul>
      </Sheet>
    </>
  );
}
