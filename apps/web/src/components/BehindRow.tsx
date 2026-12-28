import { Check, House, Undo2 } from "lucide-react";
import { checkRowTexts as texts } from "./check-row.texts";

interface BehindRowProps {
  isToRight: boolean;
  /** Something happens if the finger is lifted now. */
  isReady: boolean;
  isChecked: boolean;
}

const checkIcons = { check: Check, uncheck: Undo2 };

/** What a swipe does, on the side that the row leaves. */
export function BehindRow({ isToRight, isReady, isChecked }: BehindRowProps) {
  const action = isChecked ? "uncheck" : "check";
  const Icon = isToRight ? checkIcons[action] : House;
  return (
    <span className={`check-row-behind ${isToRight ? "to-right" : "to-left"}`} data-ready={isReady} aria-hidden="true">
      <Icon size={20} />
      {isToRight ? texts[action] : texts.haveIt}
    </span>
  );
}
