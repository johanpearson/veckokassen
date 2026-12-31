import { moreTexts } from "./more.texts";
import { type MoreRecipes, useMoreRecipes } from "./use-more-recipes";

interface MoreFromWebProps extends MoreRecipes {
  /** The recipes and the week are loaded. */
  isReady: boolean;
}

/** For somebody who wants more to choose from. Nothing when the source is off, or no kind of food can be in the week. */
export function MoreFromWeb({ isReady, ...asked }: MoreFromWebProps) {
  const { canAsk, ask, isAsking, notice } = useMoreRecipes(asked);
  if (!canAsk) return null;
  return (
    <div className="more-from-web">
      <output className="another-notice">{notice}</output>
      <button type="button" className="text-button" disabled={isAsking || !isReady} onClick={ask}>
        {moreTexts.findMore}
      </button>
    </div>
  );
}
