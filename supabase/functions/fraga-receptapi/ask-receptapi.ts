import { canBeSuggested, type CountedType, countedTypes, mostSuggested, isNameOfWare, suggestedTags, usesOf } from "@veckokassen/domain";
import { type Connection, type OnlineRecipe, receptApi, type Search, searchesInTurn } from "@veckokassen/recipe-sources";
import type { Access } from "../_shared/access.ts";
import { endFailedVisit } from "../_shared/end-visit.ts";
import { type Database, type RecipeToSave } from "./database.ts";
import { savedRow } from "./saved-row.ts";

export type { Database } from "./database.ts";

export interface Surroundings extends Omit<Connection, "key"> {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly key: string | undefined;
  readonly databaseFor: (request: Request) => Database;
  /** Before each call. */
  readonly pause: () => Promise<unknown>;
  /** From 0 up to 1. */
  readonly random: () => number;
}

interface Visit extends Pick<Surroundings, "pause" | "random"> {
  readonly source: ReturnType<typeof receptApi>;
  readonly database: Database;
}

/** The whole visit takes about 10 seconds. See maxSeconds in index.ts. */
const maxCalls = 15;
const maxTypes = 3;
const maxWares = 2;
/** The app asks when the household has fewer. */
const dishesPerWare = 2;

/** The answers are described in docs/plan/plan.json, interface receptapi. Nothing is logged. */
export async function askReceptApi(request: Request, { accessOf, key, databaseFor, fetch, ...others }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  const question = readQuestion(await request.json().catch(() => null));
  if (!question) return new Response(null, { status: 400 });
  if (!key) return Response.json({ problem: "noKey" });
  const problem = await visitReceptApi({ ...others, source: receptApi({ key, fetch }), database: databaseFor(request) }, question);
  return Response.json({ ...(problem && { problem }) });
}

interface Question {
  readonly types: readonly CountedType[];
  /** Recipes of the types that can be suggested. One with an unsure row cannot, and then another one is fetched. */
  readonly count: number;
  /** That the household wants to use up. Each gets its own dishes besides the count. */
  readonly wares: readonly string[];
  /** What the dishes with the wares may be. */
  readonly wareTypes: readonly CountedType[];
}

/** So that nothing else can be sent to ReceptAPI. */
const isKnownWare = (ware: unknown): ware is string => typeof ware === "string" && isNameOfWare(ware);

function readQuestion(body: unknown): Question | undefined {
  // An older app does not say how many, and has no wares.
  const { types, count = mostSuggested, wares = [], wareTypes = countedTypes } = Object(body);
  if (![types, wares, wareTypes].every(Array.isArray) || !Number.isInteger(count)) return undefined;
  const known = countedTypes.filter((type) => types.includes(type));
  const knownWares = [...new Set<string>(wares.filter(isKnownWare))];
  const isUsable = [known.length <= maxTypes, known.length === types.length, knownWares.length <= maxWares, knownWares.length === wares.length, count >= 1, count <= mostSuggested].every(Boolean);
  return known.length + knownWares.length > 0 && isUsable ? { types: known, count, wares: knownWares, wareTypes: countedTypes.filter((type) => wareTypes.includes(type)) } : undefined;
}

/** Returns why the visit ended early. */
async function visitReceptApi(visit: Visit, question: Question) {
  const { database } = visit;
  const claim = await database.claim(maxCalls);
  if (claim !== "free") return claim;
  let isAnyUseful: boolean;
  try {
    isAnyUseful = await fetchRecipes(visit, question);
  } catch (error) {
    return endFailedVisit(error, database.release);
  }
  await database.release({});
  return isAnyUseful ? undefined : "nothing";
}

type Rows = Parameters<typeof suggestedTags>[0];

/** What the household needs, a number of dishes of some types or with a ware. */
interface Wish {
  left: number;
  readonly suits: (recipe: Rows) => boolean;
}

/** What is left to fetch from a search. */
interface Hits {
  readonly wish: Wish;
  readonly slugs: readonly string[];
  /** To ask for when there are no more slugs. */
  readonly next: readonly Search[];
}

/** The wares first, since there may be too few calls for all. */
function searchesFor({ types, count, wares, wareTypes }: Question, random: Visit["random"]): readonly (Pick<Hits, "wish"> & { readonly searches: readonly Search[] })[] {
  const isOf = (some: readonly CountedType[]) => (recipe: Rows) => some.some((type) => suggestedTags(recipe).includes(type));
  // The same for all the types, since the count is for them together.
  const ofTypes = { left: count, suits: isOf(types) };
  return [
    ...wares.map((ware) => ({ wish: { left: dishesPerWare, suits: (recipe: Rows) => usesOf(recipe, [ware]).length > 0 && isOf(wareTypes)(recipe) }, searches: [["q", ware]] as const })),
    ...types.map((type) => ({ wish: ofTypes, searches: searchesInTurn(type, random()) })),
  ];
}

/** Returns whether any of them can be suggested. */
async function fetchRecipes({ source, database, pause, random }: Visit, question: Question) {
  const taken = new Set(await database.knownSlugs());
  let calls = 0;
  const call = async <T>(ask: () => Promise<T>): Promise<T> => {
    calls += 1;
    await pause();
    return ask();
  };
  const searchFor = async (wish: Wish, [search, ...next]: readonly Search[]): Promise<readonly Hits[]> =>
    search ? [{ wish, slugs: await call(() => source.search(search)), next }] : [];
  let hits: readonly Hits[] = [];
  for (const { wish, searches } of searchesFor(question, random)) hits = [...hits, ...(await searchFor(wish, searches))];

  let isAnyUseful = false;
  while (calls < maxCalls) {
    // One of each in turn.
    const [first, ...others] = hits.filter(({ wish }) => wish.left > 0);
    if (!first) break;
    const slug = anyOf(first.slugs.filter((each) => !taken.has(each)), random);
    if (slug === undefined) {
      hits = [...(await searchFor(first.wish, first.next)), ...others];
      continue;
    }
    hits = [...others, first];
    taken.add(slug);
    if (await isUseful(await call(() => source.recipe(slug)), { database, wish: first.wish })) {
      first.wish.left -= 1;
      isAnyUseful = true;
    }
  }
  return isAnyUseful;
}

const anyOf = (slugs: readonly string[], random: Visit["random"]): string | undefined => slugs[Math.floor(random() * slugs.length)];

/** Saves it first. One at a time, since the calls are already used if the next one fails. */
async function isUseful(recipe: OnlineRecipe | undefined, { database, wish }: Pick<Visit, "database"> & Pick<Hits, "wish">): Promise<boolean> {
  if (!recipe) return false;
  const toSave = withRows(recipe);
  const isAdded = await database.save(toSave);
  return isAdded && canBeSuggested(toSave.ingredients) && wish.suits(toSave);
}

const withRows = ({ url, rows, ...recipe }: OnlineRecipe): RecipeToSave => ({ ...recipe, source_url: url, ingredients: rows.map(savedRow) });
