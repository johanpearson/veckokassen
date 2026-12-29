import { candidatesFor, type PlannableRecipe, type SuggestionRequest } from "./candidates.ts";
import { exclusionOf } from "./exclusion.ts";
import { type CountedType, countedTypes, isAtLeast } from "./frequency.ts";
import { possibleNext } from "./possible-next.ts";

/** One choice that the household can ease. Never an allergy. */
export type EasedChoice =
  /** To any number of dinners. */
  | { readonly kind: "frequency"; readonly type: CountedType; readonly from: number; readonly isAtLeast: boolean }
  | { readonly kind: "dislike"; readonly name: string }
  | { readonly kind: "dinners"; readonly from: number; readonly to: number };

export interface Easing {
  readonly eased: readonly EasedChoice[];
  /** The recipes that fit in some week that follows the other choices. */
  readonly count: number;
}

function ease(request: SuggestionRequest, choice: EasedChoice): SuggestionRequest {
  const { frequencies, exclusions } = request;
  if (choice.kind === "dinners") return { ...request, dinners: choice.to };
  if (choice.kind === "frequency") return { ...request, frequencies: { ...frequencies, [choice.type]: null } };
  return { ...request, exclusions: { ...exclusions, dislikes: exclusions.dislikes.filter((name) => name !== choice.name) } };
}

const choicesIn = ({ frequencies, exclusions }: SuggestionRequest): readonly EasedChoice[] => [
  ...countedTypes.flatMap((type) => {
    const from = frequencies[type];
    return from === null ? [] : [{ kind: "frequency" as const, type, from, isAtLeast: isAtLeast(type, frequencies) }];
  }),
  ...exclusions.dislikes.map((name) => ({ kind: "dislike" as const, name })),
];

const dislikedIn = (recipe: PlannableRecipe, { exclusions }: SuggestionRequest): readonly string[] =>
  exclusions.dislikes.filter((name) => exclusionOf(recipe, { allergies: [], dislikes: [name] }));

export interface Limits {
  /** The recipes that fit in some week that follows every choice. */
  readonly count: number;
  /** The choice that gives the most recipes when it is eased, or several when one is not enough. undefined when nothing but the allergies can give more. */
  readonly easing: Easing | undefined;
}

/** What limits the suggestions the most. */
export function limitsOf(request: SuggestionRequest): Limits {
  const choices = choicesIn(request);
  // Reads every row of every recipe, so only once and not for each choice.
  const allowed = candidatesFor(choices.reduce(ease, request)).map((recipe) => ({ ...recipe, disliked: dislikedIn(recipe, request) }));
  const easedTo = (eased: readonly EasedChoice[]): Easing => {
    const after = eased.reduce(ease, request);
    const liked = allowed.filter(({ disliked }) => !after.exclusions.dislikes.some((name) => disliked.includes(name)));
    return { eased, count: possibleNext(liked, [], after).length };
  };
  const now = easedTo([]);
  const { count } = now;
  const best = choices.map((choice) => easedTo([choice])).reduce((most, each) => (each.count > most.count ? each : most), now);
  if (best !== now) return { count, easing: best };

  const { length: most } = allowed;
  if (most <= count) return { count, easing: undefined };
  const fewer: readonly EasedChoice[] = most < request.dinners ? [{ kind: "dinners", from: request.dinners, to: most }] : [];
  // Takes back each one that is not needed. What somebody dislikes goes first, since that is for every week.
  const easing = choices.toReversed().reduce((all, choice) => {
    const without = easedTo(all.eased.filter((each) => each !== choice));
    return without.count > count ? without : all;
  }, easedTo([...fewer, ...choices]));
  return { count, easing };
}
