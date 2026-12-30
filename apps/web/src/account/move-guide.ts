import { type Guide, stepOf } from "../guide/guide";
import { saveGuide } from "../guide/save-guide";
import type { Household } from "./household";

const withGuide = (household: Household, guide: Guide): Household => (household.kind === "found" ? { ...household, guideStep: stepOf(guide) } : household);

/** Another step, or out of the guide. false when it was not saved, and then nothing changes. */
export const moveGuideIn = (setHousehold: (change: (now: Household) => Household) => void) => async (to: Guide) => {
  const isSaved = await saveGuide(to);
  if (isSaved) setHousehold((now) => withGuide(now, to));
  return isSaved;
};
