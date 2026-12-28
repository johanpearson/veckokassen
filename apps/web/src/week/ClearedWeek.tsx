import type { RefObject } from "react";
import { Toast } from "../components/Toast";
import type { LatestChange } from "../design/latest-change";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface ClearedWeekProps {
  week: Pick<Week, "recipeIds" | "clearing">;
  /** Something else than a cleared week. */
  latest?: LatestChange | undefined;
  /** Gets the focus from a pressed button, since that disappears. */
  ref: RefObject<HTMLDivElement | null>;
}

/** Stays as long as the week is empty, so that nobody has to hurry. */
function clearedText({ recipeIds = [], clearing }: ClearedWeekProps["week"]): LatestChange | undefined {
  if (clearing.offersUndo && recipeIds.length === 0) return { text: weekTexts.cleared, undo: () => void clearing.undo(), stays: true };
  return clearing.isBusy ? { text: weekTexts.clearing } : undefined;
}

/** Says what has just been changed, with a way back. */
export const ClearedWeek = ({ week, latest = clearedText(week), ref }: ClearedWeekProps) => <Toast ref={ref} latest={latest} onClose={week.clearing.closeUndo} isBusy={week.clearing.isBusy} />;
