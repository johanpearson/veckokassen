import { type KeyboardEvent, useId, useState } from "react";
import { planTexts } from "./plan.texts";

interface BudgetFieldProps {
  budget: number;
  onChange: (budget: number) => void;
}

/** "1 200" is fine too. The database has the same limits, see supabase/migrations/20261231120000_usual_choices.sql. */
function kronorIn(text: string): number | undefined {
  const digits = text.replaceAll(/\s/gu, "");
  return /^[1-9]\d{0,4}$/u.test(digits) ? Number(digits) : undefined;
}

/** Saved when the person leaves the field. */
export function BudgetField({ budget, onChange }: BudgetFieldProps) {
  const [isWrong, setIsWrong] = useState(false);
  const id = useId();
  const save = (text: string) => {
    const kronor = kronorIn(text);
    setIsWrong(kronor === undefined);
    if (kronor !== undefined && kronor !== budget) onChange(kronor);
  };
  const leaveOnEnter = ({ key, currentTarget }: KeyboardEvent<HTMLInputElement>) => key === "Enter" && currentTarget.blur();
  return (
    <>
      <div className="budget-field">
        <label htmlFor={id}>{planTexts.budget}</label>
        <input id={id} defaultValue={budget} inputMode="numeric" autoComplete="off" aria-invalid={isWrong} aria-describedby={`${id}-problem`} onBlur={(event) => save(event.currentTarget.value)} onKeyDown={leaveOnEnter} />
      </div>
      <p id={`${id}-problem`} role="alert">
        {isWrong && planTexts.wrongBudget}
      </p>
    </>
  );
}
