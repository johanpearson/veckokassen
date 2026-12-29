import { useEffect, useRef, useState } from "react";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Swapping } from "./swap-in";
import "./SwapButton.css";
import { weekTexts } from "./week.texts";

interface SwapButtonProps {
  recipe: SavedRecipe;
  /** Without it the app finds another recipe. */
  to?: SavedRecipe;
  isInWeek: boolean;
  swapping: Swapping;
}

function problemAfter(result: ReturnType<Swapping["swap"]>, isInWeek: boolean): string | undefined {
  const none = isInWeek ? weekTexts.noneOfSameType : weekTexts.noneLeft;
  return { swapped: undefined, busy: weekTexts.isSaving, none }[result];
}

/** Changes a suggestion to another one, or says that there is none. */
export function SwapButton({ recipe, to, isInWeek, swapping: { isReady, latest, swap } }: SwapButtonProps) {
  const [problem, setProblem] = useState<{ readonly text: string | undefined; readonly wasInWeek: boolean }>();
  const button = useRef<HTMLButtonElement>(null);
  const isNew = latest?.to === recipe;
  // The pressed button disappeared with the other recipe.
  useEffect(() => {
    if (isNew) button.current?.focus({ preventScroll: true });
  }, [isNew]);
  const press = () => {
    setProblem({ text: problemAfter(swap(recipe, to), isInWeek), wasInWeek: isInWeek });
  };
  return (
    <>
      <button ref={button} type="button" className="text-button swap" aria-label={weekTexts.swapLabel(recipe, to)} disabled={!isReady} onClick={press}>
        {weekTexts.swap}
      </button>
      {problem?.text && problem.wasInWeek === isInWeek && <p role="alert">{problem.text}</p>}
    </>
  );
}
