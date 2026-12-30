import { useLayoutEffect, useState } from "react";
import type { Guide } from "./guide";
import { guideTexts } from "./guide.texts";

/** Saves where the household is. false when that did not work. */
export type Move = (to: Guide) => Promise<boolean>;

/** Leaves a screen in the guide, once however many times it is pressed, and says why when it can't. */
export function useMove(onMove: Move) {
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // The pressed button is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, []);

  /** check tells why it is too early to go on. */
  const move = async (to: Guide, check?: () => Promise<string | undefined>) => {
    if (isBusy) return false;
    setIsBusy(true);
    setProblem(undefined);
    const reason = await check?.();
    const isMoved = !reason && (await onMove(to));
    if (isMoved) return true;
    setProblem(reason ?? guideTexts.notSaved);
    setIsBusy(false);
    return false;
  };
  return { problem, move };
}
