import { bestFirst, candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { cheapestWeek } from "./cheapest-week.ts";
import { possibleNext } from "./possible-next.ts";
import { hasWishedStyle, type StyleWishes } from "./style-wish.ts";

/** The ids of the recipes. */
export interface Suggestions {
  /** One for each dinner. Together they have exactly the chosen number of each kind of food. */
  readonly week: readonly string[];
  /** To change to. */
  readonly others: readonly string[];
}

/** The week and the others together. */
const wanted = 12;

/** Every other place is for a recipe with a heart. Each imported recipe gets one, so with more places the same recipes would come every week.
 * Every fourth is for a new recipe from the web, or they would rarely be seen among all the others. */
function hasPlace({ isSaved, isNew }: PlannableRecipe, place: number): boolean {
  return place % 2 === 1 ? isSaved : place % 4 === 2 && isNew;
}

/** A chosen style goes first, also in the places above. */
const nextWith = (styles: StyleWishes) => (candidates: readonly PlannableRecipe[], place: number): PlannableRecipe | undefined => {
  const [best] = candidates;
  if (!best) return best;
  const isStyled = hasWishedStyle(best, styles);
  return candidates.find((recipe) => hasPlace(recipe, place) && !recipe.wasLastWeek && hasWishedStyle(recipe, styles) === isStyled) ?? best;
};

const without = (recipes: readonly PlannableRecipe[], chosen: readonly PlannableRecipe[]) => recipes.filter((recipe) => !chosen.includes(recipe));

/** A week that follows every choice, and others to change to. "tooFew" when there is no such week. */
export function suggest(request: SuggestionRequest): Suggestions | "tooFew" {
  const { dinners, isCheapest } = request;
  // A heart does not make a recipe cheaper.
  const nextOf = isCheapest ? ([best]: readonly PlannableRecipe[]) => best : nextWith(request.styles);
  /** Adds recipes one at a time, until there are enough or none that can come next. */
  const filled = (chosen: readonly PlannableRecipe[], count: number, candidatesAfter: (chosen: readonly PlannableRecipe[]) => readonly PlannableRecipe[]): readonly PlannableRecipe[] => {
    const next = chosen.length < count ? nextOf(candidatesAfter(chosen), chosen.length) : undefined;
    return next ? filled([...chosen, next], count, candidatesAfter) : chosen;
  };
  const all = candidatesFor(request);
  const fresh = all.filter(({ wasLastWeek }) => !wasLastWeek);
  const weekFrom = (recipes: readonly PlannableRecipe[]) =>
    isCheapest ? (cheapestWeek(recipes, request)?.toSorted(bestFirst(request)) ?? []) : filled([], dinners, (chosen) => possibleNext(without(recipes, chosen), chosen, request));
  // Last week's recipes are only for a week that is not possible without them.
  const week = [fresh, all].map(weekFrom).find(({ length }) => length === dinners);
  if (!week) return "tooFew";
  // Only those that fit in some week that follows the choices.
  const possible = possibleNext(all, [], request);
  const ids = filled(week, wanted, (chosen) => without(possible, chosen)).map(({ id }) => id);
  return { week: ids.slice(0, dinners), others: ids.slice(dinners) };
}
