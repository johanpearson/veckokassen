import type { RefObject } from "react";
import { Sheet } from "../components/Sheet";
import { homeTexts } from "./home.texts";

export interface DayChoice {
  readonly name: string;
  /** What a move there leads to. */
  readonly about: string;
  readonly move: () => Promise<void>;
}

interface DaysSheetProps {
  ref: RefObject<HTMLDialogElement | null>;
  days: readonly DayChoice[];
  /** The pressed row can disappear, so the focus must go somewhere else. */
  onChange: () => void;
}

/** Where a dish can be moved. */
export function DaysSheet({ ref, days, onChange }: DaysSheetProps) {
  const press = ({ move }: DayChoice) => {
    ref.current?.close();
    onChange();
    void move();
  };
  return (
    <Sheet ref={ref} title={homeTexts.moveTo}>
      <ul>
        {days.map((day) => (
          <li key={day.name}>
            <button type="button" className="two-lines" onClick={() => press(day)}>
              {day.name} <span className="support">{day.about}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
