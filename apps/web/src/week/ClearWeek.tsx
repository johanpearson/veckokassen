import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

/** Asks nothing first, since it can be undone. */
export function ClearWeek({ week: { recipeIds = [], clearing }, onPress }: { week: Week; onPress: () => void }) {
  if (recipeIds.length === 0) return null;
  const clear = () => {
    onPress();
    void clearing.clear();
  };
  return (
    <div className="clear-week">
      <button type="button" className="text-button" disabled={clearing.isBusy} onClick={clear}>
        {weekTexts.clear}
      </button>
    </div>
  );
}
