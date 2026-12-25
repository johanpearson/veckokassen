import { bestFirst, candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { cheapestWeek } from "./cheapest-week.ts";
import { type LastResort, possibleNext, type WeekToFill } from "./possible-next.ts";
import { hasWishedStyle, type StyleWishes } from "./style-wish.ts";

/** The ids of the recipes. */
export interface Suggestions {
  /** One for each dinner. Together they have exactly the chosen number of each kind of food. */
  readonly week: readonly string[];
  /** To change to. */
  readonly others: readonly string[];
}

/** The week and the others together. */
export const mostSuggested = 12;
/** Fewer than this is less to choose from than the app promises, so the reserve fills up to it. */
export const fewestPromised = 10;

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

/** A week with as few as possible of one kind, for a request where some week is possible. */
function withFewest(kind: LastResort, recipes: readonly PlannableRecipe[], request: SuggestionRequest & WeekToFill): SuggestionRequest & WeekToFill {
  const requests = Array.from({ length: request.dinners }, (_, count) => ({ ...request, exactly: { ...request.exactly, [kind]: count } }));
  return requests.find((each) => possibleNext(recipes, [], each).length > 0) ?? request;
}

/** The recipes that can come after the chosen ones among the suggestions. */
function othersAfter(possible: readonly PlannableRecipe[], chosen: readonly PlannableRecipe[]): readonly PlannableRecipe[] {
  const left = without(possible, chosen);
  return left[0]?.isReserve && chosen.length >= fewestPromised ? [] : left;
}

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
  // Only those that fit in some week that follows the choices.
  const possible = possibleNext(all, [], request);
  if (possible.length === 0) return "tooFew";
  // Rather one from the reserve than one from last week.
  const toFill = withFewest("isReserve", possible, withFewest("wasLastWeek", possible, request));
  const week = isCheapest
    ? (cheapestWeek(possible, toFill)?.toSorted(bestFirst(request)) ?? [])
    : filled([], dinners, (chosen) => possibleNext(without(possible, chosen), chosen, toFill));
  const ids = filled(week, mostSuggested, (chosen) => othersAfter(possible, chosen)).map(({ id }) => id);
  return { week: ids.slice(0, dinners), others: ids.slice(dinners) };
}
