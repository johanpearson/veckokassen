import { useEffect, useState } from "react";
import type { ExclusionChange } from "../exclusions/exclusions";
import { useExclusions } from "../exclusions/use-exclusions";
import { loadAnswers } from "./load-answers";
import { saveNoAllergies } from "./save-guide";

/** What the household leaves out, and whether somebody has answered that there are no allergies. */
export function useAllergyAnswer() {
  const { exclusions, problem, change } = useExclusions();
  // undefined until it is loaded, or answered before that.
  const [noAllergies, setNoAllergies] = useState<boolean>();
  const [isNotSaved, setIsNotSaved] = useState(false);
  useEffect(() => void loadAnswers().then((loaded) => loaded && setNoAllergies((now) => now ?? loaded.noAllergies)), []);

  const answerNone = async (isNowNone: boolean) => {
    setNoAllergies(isNowNone);
    const isSaved = await saveNoAllergies(isNowNone);
    setIsNotSaved(!isSaved);
    if (!isSaved) setNoAllergies((await loadAnswers())?.noAllergies ?? false);
  };
  const changeWare = (next: ExclusionChange) => {
    // Before the allergy is saved, so that a lost one is no answer instead of the old one.
    if (noAllergies && next.ware.kind === "allergy") void answerNone(false);
    change(next);
  };
  return { exclusions, problem: isNotSaved ? ("failed" as const) : problem, change: changeWare, isNone: noAllergies === true, answerNone };
}
