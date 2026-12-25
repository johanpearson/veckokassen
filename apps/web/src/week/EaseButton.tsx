import type { EasedChoice } from "@veckokassen/domain";
import { type RefObject, useState } from "react";
import { easingTexts } from "./easing.texts";
import type { Week } from "./use-week";

interface EaseButtonProps {
  eased: readonly EasedChoice[];
  week: Week;
  /** The button has been pressed, and new suggestions are on their way. */
  easingRef: RefObject<boolean>;
}

export function EaseButton({ eased, week, easingRef }: EaseButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const press = async () => {
    setIsSaving(true);
    easingRef.current = true;
    if (!(await week.ease(eased))) easingRef.current = false;
    setIsSaving(false);
  };
  return (
    <button type="button" className="main-button" disabled={!week.plan || isSaving} onClick={() => void press()}>
      {easingTexts.ease(eased)}
    </button>
  );
}
