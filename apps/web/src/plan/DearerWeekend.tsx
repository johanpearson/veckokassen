import { useId } from "react";
import { planTexts } from "./plan.texts";

interface DearerWeekendProps {
  isAllowed: boolean;
  onChange: (isAllowed: boolean) => void;
}

const texts = planTexts.dearerWeekend;

/** Whether one dish on the weekend may cost more than the price choice says. */
export function DearerWeekend({ isAllowed, onChange }: DearerWeekendProps) {
  const id = useId();
  return (
    <div className="link-row">
      <span>
        <strong id={id}>{texts.title}</strong>
        <span className="support" id={`${id}-about`}>
          {texts.about}
        </span>
      </span>
      <button type="button" className="toggle" role="switch" aria-checked={isAllowed} aria-labelledby={id} aria-describedby={`${id}-about`} onClick={() => onChange(!isAllowed)} />
    </div>
  );
}
