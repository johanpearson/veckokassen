import { useEffect, useState } from "react";
import { hasAnsweredAllergies } from "./guide-answers";
import { loadAnswers } from "./load-answers";
import { saveNoAllergies } from "./save-guide";
import { useExclusions } from "../exclusions/use-exclusions";

/** What the household leaves out, and whether anybody has answered about allergies. */
export function useAllergyAnswer() {
  const { exclusions, problem, change } = useExclusions();
  // undefined until it is loaded, or answered before that.
  const [noAllergies, setNoAllergies] = useState<boolean>();
  const [isNotSaved, setIsNotSaved] = useState(false);
  useEffect(() => void loadAnswers().then((loaded) => loaded && setNoAllergies((now) => now ?? loaded.noAllergies)), []);

  const allergies = exclusions?.allergies ?? [];
  const isNone = noAllergies === true && allergies.length === 0;
  const answerNone = (isNowNone: boolean) => {
    setNoAllergies(isNowNone);
    setIsNotSaved(false);
    for (const name of allergies) change({ ware: { kind: "allergy", name }, isExcluded: false });
    void saveNoAllergies(isNowNone).then((isSaved) => {
      if (isSaved) return;
      setNoAllergies(!isNowNone);
      setIsNotSaved(true);
    });
  };
  const isAnswered = hasAnsweredAllergies({ noAllergies: isNone, exclusions: allergies.map((name) => ({ kind: "allergy", name })) });
  return { exclusions, problem: isNotSaved ? ("failed" as const) : problem, change, isNone, isAnswered, answerNone };
}
