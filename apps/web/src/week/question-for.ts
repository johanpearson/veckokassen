import { candidatesFor, type CountedType, countedTypes, exclusionOf, isAtLeast, isNameOfWare, limitedTypes, mostSuggested, toUseUp, typeCounts, usesOf } from "@veckokassen/domain";
import { isReserve } from "../recipes/is-reserve";
import { isNew } from "../recipes/receptapi";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { requestWithout, weeksAgoOf } from "./suggestion-for";
import type { Week } from "./use-week";
import type { LoadedWeek } from "./week-recipes";

/** With fewer the family has soon seen them all. Half of them get a place of their own among the suggestions, see hasPlace in packages/domain. */
const enoughNew = 6;
/** Each one is a call of the day's 100. */
const maxTypes = 3;
const maxWares = 2;
/** With one the household cannot change to another. */
const enoughWithWare = 2;

interface Asked {
  readonly week: Pick<Week, "name"> & Pick<LoadedWeek, "recipeIds" | "dishes" | "recentWeeks" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly swappedOut: readonly string[];
  readonly now: number;
}

/** What to fetch from ReceptAPI. */
export interface Question {
  /** Those that the week lacks first. None when only the wares lack dishes. */
  readonly types: readonly CountedType[];
  /** How many recipes of the types that can be suggested. */
  readonly count: number;
  /** That are to be used up and have too few dishes. The function fetches two for each. */
  readonly wares?: readonly string[];
  /** What the dishes with the wares may be. */
  readonly wareTypes?: readonly CountedType[];
}

/** What is missing for the week and those to change to. */
interface Missing {
  readonly ofType: ReadonlyMap<CountedType, number>;
  /** For the dinners without a chosen type. Those of a type with a least number can fill them too. */
  readonly ofFree: number;
  /** Of any type that can be in the week. */
  readonly inAll: number;
}

/** The reserve and those of the last four weeks do not count. */
const countedIn = ({ week, recipes }: Asked) => recipes.filter((recipe) => !isReserve(recipe) && !weeksAgoOf(recipe, week));
const candidatesIn = (asked: Asked) => candidatesFor(requestWithout({ ...asked, recipes: countedIn(asked), seed: 0 }));

/** With no free dinners only those of a chosen type can be in the week. */
const withRoom = (candidates: ReturnType<typeof candidatesFor>, plan: Asked["week"]["plan"]) => (freeDinners(plan) > 0 ? candidates : candidates.filter((recipe) => limitedTypes(recipe, plan).length > 0));

/** Only what the app knows as food, since the name is sent to ReceptAPI. */
function waresFor(asked: Asked): readonly string[] {
  const { plan, exclusions } = asked.week;
  const candidates = withRoom(candidatesIn(asked), plan);
  const isEaten = (ware: string) => !exclusionOf({ ingredients: [{ status: "clear", original: ware, item: ware }], statedAllergies: [] }, exclusions);
  const isLacking = (ware: string) => candidates.filter((recipe) => usesOf(recipe, [ware]).length > 0).length < enoughWithWare;
  return toUseUp(plan.useUp).useUp.filter((ware) => isNameOfWare(ware) && isEaten(ware) && isLacking(ware)).slice(0, maxWares);
}

function newOf(usable: ReturnType<typeof candidatesFor>, { recipes, now }: Asked) {
  const newIds = new Set(recipes.filter((recipe) => isNew(recipe, now)).map(({ id }) => id));
  return usable.filter(({ id }) => newIds.has(id));
}

/** The least numbers are taken from the same recipes, except for what is missing of them. */
const leastFound = (plan: Asked["week"]["plan"], ofType: Missing["ofType"]) =>
  countedTypes.filter((type) => isAtLeast(type, plan)).reduce((sum, type) => sum + (plan[type] ?? 0) - (ofType.get(type) ?? 0), 0);

function missingFor(asked: Asked): Missing {
  const { plan } = asked.week;
  const candidates = candidatesIn(asked);
  const usable = withRoom(candidates, plan);
  const ofType = new Map(typeCounts(usable, plan).filter(({ count, wanted }) => count < wanted).map(({ type, count, wanted }) => [type, wanted - count]));
  const open = candidates.filter((recipe) => limitedTypes(recipe, plan).every((type) => isAtLeast(type, plan)));
  return {
    ofType,
    ofFree: Math.max(0, freeDinners(plan) + leastFound(plan, ofType) - open.length),
    inAll: Math.max(0, mostSuggested - usable.length, enoughNew - newOf(usable, asked).length),
  };
}

const freeDinners = (plan: Asked["week"]["plan"]) => plan.dinners - countedTypes.reduce((sum, type) => sum + (plan[type] ?? 0), 0);

/** Those that can be in the week. */
const possibleTypes = (plan: Asked["week"]["plan"]) => countedTypes.filter((type) => (freeDinners(plan) > 0 ? plan[type] !== 0 : plan[type]));
const startingAt = (first: number, types: readonly CountedType[]) => [...types.slice(first), ...types.slice(0, first)];

/** Another first one each week, so that all of them get their turn. */
function typesInTurn({ name, plan }: Asked["week"]): readonly CountedType[] {
  const possible = possibleTypes(plan);
  return startingAt(Number(name.slice(-2)) % possible.length || 0, possible);
}

/** For somebody who asks for more although there are enough. chance is from 0 up to 1, so that another time gives other kinds. undefined when no kind can be in the week. */
export function moreFor(plan: Asked["week"]["plan"], chance: number): Question | undefined {
  const possible = possibleTypes(plan);
  return possible.length > 0 ? { types: startingAt(Math.floor(chance * possible.length), possible).slice(0, maxTypes), count: mostSuggested } : undefined;
}

/** undefined when there are enough recipes that follow the choices, of each chosen type and with each ware that is to be used up too, and enough of them are new. */
export function questionFor(asked: Asked): Question | undefined {
  const [wares, ofTypes] = [waresFor(asked), questionOfTypes(asked)];
  // With no kind of food there is no week to put them in.
  const wareTypes = possibleTypes(asked.week.plan);
  return wares.length > 0 && wareTypes.length > 0 ? { types: [], count: mostSuggested, ...ofTypes, wares, wareTypes } : ofTypes;
}

function questionOfTypes(asked: Asked): Question | undefined {
  const { ofType, ofFree, inAll } = missingFor(asked);
  const most = Math.max(0, ...ofType.values());
  if (inAll + most + ofFree === 0) return undefined;
  // The function takes one of each type in turn, so with too many types there are too few of the one that is lacking.
  const freeTypes = Math.min(ofFree, maxTypes);
  const typesWithRoom = Math.max(ofType.size + freeTypes, Math.floor(inAll / most) || 0);
  const isFree = (type: CountedType) => ofFree > 0 && (asked.week.plan[type] === null || isAtLeast(type, asked.week.plan));
  const rank = (type: CountedType) => ofType.get(type) ?? (isFree(type) ? 0.5 : 0);
  const types = typesInTurn(asked.week).toSorted((a, b) => rank(b) - rank(a)).slice(0, Math.min(maxTypes, typesWithRoom));
  const freeShare = Math.ceil(ofFree / Math.max(1, types.filter(isFree).length));
  const share = Math.max(...types.map((type) => (ofType.get(type) ?? 0) + (isFree(type) ? freeShare : 0)));
  return types.length === 0 ? undefined : { types, count: Math.min(mostSuggested, Math.max(inAll, share * types.length)) };
}
