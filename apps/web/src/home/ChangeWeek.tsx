import { useRef } from "react";
import { Sheet } from "../components/Sheet";
import { rememberWeek } from "../week/last-shown-week";
import { weekTexts } from "../week/week.texts";
import { planUrl, weekUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import type { HomeWeek } from "./use-home-week";

interface ChangeWeekProps {
  week: HomeWeek;
  /** Everything here disappears with the week, so the focus must go somewhere else. */
  onClear: () => void;
}

export function ChangeWeek({ week: { name, clearing }, onClear }: ChangeWeekProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  /** Asks nothing first, since it can be undone. */
  const clear = () => {
    sheet.current?.close();
    onClear();
    void clearing.clear();
  };
  return (
    <>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {homeTexts.change}
      </button>
      <Sheet ref={sheet} title={homeTexts.changeWeek}>
        <ul>
          <li>
            <a href={weekUrl(name)}>{homeTexts.swap}</a>
          </li>
          <li>
            <a href={planUrl} onClick={() => rememberWeek(name)}>
              {weekTexts.changeChoices}
            </a>
          </li>
          <li>
            <button type="button" disabled={clearing.isBusy} onClick={clear}>
              {weekTexts.clear}
            </button>
          </li>
        </ul>
      </Sheet>
    </>
  );
}
