import type { RefObject } from "react";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface ClearedWeekProps {
  week: Pick<Week, "recipeIds" | "clearing">;
  /** Gets the focus from a pressed button, since that disappears. */
  ref: RefObject<HTMLDivElement | null>;
}

/** Stays as long as the week is empty, so that nobody has to hurry. */
export function ClearedWeek({ week: { recipeIds = [], clearing }, ref }: ClearedWeekProps) {
  const canUndo = clearing.isCleared && recipeIds.length === 0;
  const undo = () => {
    ref.current?.focus({ preventScroll: true });
    void clearing.undo();
  };
  return (
    <div ref={ref} className="cleared-week" tabIndex={-1}>
      <output>{canUndo ? weekTexts.cleared : clearing.isBusy && weekTexts.clearing}</output>
      {canUndo && (
        <button type="button" className="text-button" disabled={clearing.isBusy} onClick={undo}>
          {weekTexts.undo}
        </button>
      )}
    </div>
  );
}
