import type { NearbyStore } from "@veckokassen/price-sources";
import type { ExcludedWare } from "../exclusions/exclusions";
import type { Guide } from "./guide";

/** What the household has filled in, wherever it was done. */
export interface GuideAnswers {
  /** null for a household from before the guide. */
  readonly guide: Guide | null;
  /** Somebody has answered that there are none. */
  readonly noAllergies: boolean;
  readonly exclusions: readonly ExcludedWare[];
  readonly recipes: readonly object[];
  /** Only the chosen ones. */
  readonly stores: readonly Pick<NearbyStore, "chain" | "name">[];
}

export const hasAnsweredAllergies = ({ noAllergies, exclusions }: Pick<GuideAnswers, "noAllergies" | "exclusions">) => noAllergies || exclusions.some(({ kind }) => kind === "allergy");

export type LeftToAnswer = "exclusions" | "recipes" | "stores";

/** What to remind of on Hem. The allergies stay also when the list is closed, or no answer would look like no allergies. */
export function leftToAnswer(answers: GuideAnswers, hasStorePrices: boolean): readonly LeftToAnswer[] {
  const { guide, recipes, stores } = answers;
  if (guide !== "left" && guide !== "closed") return [];
  const isOpen = guide === "left";
  const isLeft = {
    exclusions: !hasAnsweredAllergies(answers),
    recipes: isOpen && recipes.length === 0,
    stores: isOpen && hasStorePrices && stores.length === 0,
  };
  return (["exclusions", "recipes", "stores"] as const).filter((each) => isLeft[each]);
}
