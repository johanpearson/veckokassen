import { type Guide, stepOf } from "../guide/guide";
import { saveGuide } from "../guide/save-guide";
import type { Household } from "./household";

const withGuide = (household: Household, guide: Guide): Household => (household.kind === "found" ? { ...household, guideStep: stepOf(guide) } : household);

/** Another step, or out of the guide. false when it was not saved, and then nothing changes. Opens the app again when the guide was finished on another phone. */
export const moveGuideIn = (setHousehold: (change: (now: Household) => Household) => void) => async (to: Guide) => {
  const answer = await saveGuide(to);
  if (answer === "finished") location.reload();
  if (answer === "saved") setHousehold((now) => withGuide(now, to));
  return answer === "saved";
};
