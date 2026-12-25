import type { EasedChoice } from "@veckokassen/domain";
import { type LoadedExclusions, saveExclusion } from "../exclusions/exclusions";
import { savePlan, type WeekPlan } from "./week-plan";

const planChange = (eased: readonly EasedChoice[]): Partial<WeekPlan> =>
  eased.reduce<Partial<WeekPlan>>((change, choice) => {
    if (choice.kind === "dislike") return change;
    return choice.kind === "dinners" ? { ...change, dinners: choice.to } : { ...change, [choice.type]: null };
  }, {});

const withoutDislikes = (exclusions: LoadedExclusions, names: readonly string[]): LoadedExclusions => ({ ...exclusions, dislikes: exclusions.dislikes.filter((name) => !names.includes(name)) });

/** Returns the names that are not there any more. */
async function removeDislikes(names: readonly string[]): Promise<readonly string[]> {
  const areRemoved = await Promise.all(names.map((name) => saveExclusion({ ware: { kind: "dislike", name }, isExcluded: false })));
  return names.filter((_, index) => areRemoved[index]);
}

interface Choices {
  readonly plan: WeekPlan;
  readonly exclusions: LoadedExclusions;
}

/** Only some of them can have been saved. */
async function saveEased(week: string, eased: readonly EasedChoice[]) {
  const change = planChange(eased);
  const dislikes = eased.flatMap((choice) => (choice.kind === "dislike" ? [choice.name] : []));
  const isPlanEased = Object.keys(change).length > 0;
  const [plan, removed] = await Promise.all([isPlanEased ? savePlan({ week, change }) : undefined, removeDislikes(dislikes)]);
  return { plan, removed, isSaved: (!isPlanEased || plan !== undefined) && removed.length === dislikes.length };
}

interface Asked {
  readonly name: string;
  readonly show: (change: (ids: readonly string[], exclusions: LoadedExclusions) => Partial<Choices> & { readonly problem?: "notEased" }) => void;
}

/** Eases choices, and shows them when they are saved. false when they were not all saved. */
export const easingChoices = ({ name, show }: Asked) => async (eased: readonly EasedChoice[]): Promise<boolean> => {
  const { plan, removed, isSaved } = await saveEased(name, eased);
  // An allergy can have been added meanwhile, so the names are taken from what is shown now.
  show((_, exclusions) => ({ exclusions: withoutDislikes(exclusions, removed), ...(plan && { plan }), ...(!isSaved && { problem: "notEased" }) }));
  return isSaved;
};
