import { loadExclusions } from "../exclusions/exclusions";
import { exclusionsTexts } from "../exclusions/exclusions.texts";
import { hasAnsweredAllergies } from "./guide-answers";
import { guideTexts } from "./guide.texts";
import { loadAnswers } from "./load-answers";

/** Why the household has not answered about allergies, as the database has it. A change that was lost is not an answer. */
export async function whyNoAnswer(): Promise<string | undefined> {
  const saved = await loadExclusions();
  const answers = await loadAnswers();
  if (saved === "unreachable" || !answers) return exclusionsTexts.problems.unreachable;
  if (saved.isChangeLost) return exclusionsTexts.problems.failed;
  return hasAnsweredAllergies(answers) ? undefined : guideTexts.exclusions.noAnswer;
}
