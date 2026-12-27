import { useEffect, useState } from "react";
import { hasNotices, startNotices, stopNotices } from "./phone-notices";
import type { noticesTexts } from "./notices.texts";

/** For this phone only. isOn is undefined until we know. */
export function useNotices() {
  const [isOn, setIsOn] = useState<boolean>();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<keyof typeof noticesTexts.problems>();
  useEffect(() => void hasNotices().then(setIsOn), []);

  const change = async () => {
    // The switch is not disabled, because it would lose its focus.
    if (isBusy) return;
    setIsBusy(true);
    setProblem(undefined);
    const outcome = isOn ? await stopNotices() : await startNotices();
    setIsOn(outcome === "on");
    if (outcome === "denied" || outcome === "failed") setProblem(outcome);
    setIsBusy(false);
  };
  return { isOn, problem, change };
}
