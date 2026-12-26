import type { RefObject } from "react";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

export interface LatestChange {
  readonly text: string;
  readonly undo?: (() => void) | undefined;
}

interface ClearedWeekProps {
  week: Pick<Week, "recipeIds" | "clearing">;
  /** Something else than a cleared week. */
  latest?: LatestChange | undefined;
  /** Gets the focus from a pressed button, since that disappears. */
  ref: RefObject<HTMLDivElement | null>;
}

/** Stays as long as the week is empty, so that nobody has to hurry. */
function clearedText({ recipeIds = [], clearing }: ClearedWeekProps["week"]): LatestChange | undefined {
  if (clearing.isCleared && recipeIds.length === 0) return { text: weekTexts.cleared, undo: () => void clearing.undo() };
  return clearing.isBusy ? { text: weekTexts.clearing } : undefined;
}

/** Says what has just been changed, with a way back. */
export function ClearedWeek({ week, latest = clearedText(week), ref }: ClearedWeekProps) {
  const undo = () => {
    ref.current?.focus({ preventScroll: true });
    latest?.undo?.();
  };
  return (
    <div ref={ref} className="cleared-week" tabIndex={-1}>
      <output>{latest?.text}</output>
      {latest?.undo && (
        <button type="button" className="text-button" disabled={week.clearing.isBusy} onClick={undo}>
          {weekTexts.undo}
        </button>
      )}
    </div>
  );
}
