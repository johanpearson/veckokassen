import { Check, House, Undo2 } from "lucide-react";
import { checkRowTexts as texts } from "./check-row.texts";

export interface BehindRowProps {
  /** What a swipe does. */
  action: "check" | "uncheck" | "haveIt";
  /** It happens if the finger is lifted now. */
  isReady: boolean;
}

const icons = { check: Check, uncheck: Undo2, haveIt: House };

/** On the side that the row leaves. */
export function BehindRow({ action, isReady }: BehindRowProps) {
  const Icon = icons[action];
  return (
    <span className={`check-row-behind ${action === "haveIt" ? "to-left" : "to-right"}`} data-ready={isReady} aria-hidden="true">
      <Icon size={20} />
      {texts[action]}
    </span>
  );
}
