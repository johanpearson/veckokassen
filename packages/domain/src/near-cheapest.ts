import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import type { Priced } from "./week-price.ts";

type Week = readonly PlannableRecipe[];

/** How much more than the cheapest week another one may cost, to have more recipes with a chosen style or a heart, or to be another week. */
const mostTimesCheapest = 1.1;

/** Each is more than all that comes after it. */
const [wish, heart, seenBefore] = [1e8, 1e7, 1e4];

export const isSameWeek = (week: readonly string[], other: readonly string[]) => week.length === other.length && week.every((id) => other.includes(id));

/** The lower the better: most recipes with a chosen style first, then most hearts, then the fewest recipes from the weeks that the person has seen, and then the lowest sum. Infinity for a week that is too dear, not as good otherwise, or seen before. */
export function scoringNear(cheapest: Priced, { priced, isWished, seenWeeks = [] }: { readonly priced: (week: Week) => Priced; readonly isWished: (recipe: PlannableRecipe) => boolean } & Pick<SuggestionRequest, "seenWeeks">) {
  const seen = seenWeeks.flat();
  const timesSeen = new Map(seen.map((id) => [id, seen.filter((each) => each === id).length]));
  return (week: Week): number => {
    const { penalty, kronor } = priced(week);
    if (penalty > cheapest.penalty || kronor > cheapest.kronor * mostTimesCheapest) return Infinity;
    const ids = week.map(({ id }) => id);
    if (seenWeeks.some((each) => isSameWeek(ids, each))) return Infinity;
    return week.reduce((sum, recipe) => sum - (isWished(recipe) ? wish : 0) - (recipe.isSaved ? heart : 0) + (timesSeen.get(recipe.id) ?? 0) * seenBefore, kronor);
  };
}
