import { canBeSuggested, type CountedType, countedTypes, mostSuggested, suggestedTags } from "@veckokassen/domain";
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
  /** Recipes that can be suggested. One with an unsure row cannot, and then another one is fetched. */
  readonly count: number;
}

function readQuestion(body: unknown): Question | undefined {
  // An older app does not say how many.
  const { types, count = mostSuggested } = Object(body);
  if (!Array.isArray(types) || !Number.isInteger(count)) return undefined;
  const known = countedTypes.filter((type) => types.includes(type));
  const isUsable = [known.length <= maxTypes, known.length === types.length, count >= 1, count <= mostSuggested].every(Boolean);
  return known.length > 0 && isUsable ? { types: known, count } : undefined;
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

/** What is left to fetch for a kind of food. */
interface Hits {
  readonly type: CountedType;
  readonly slugs: readonly string[];
  /** To ask for when there are no more slugs. */
  readonly next: readonly Search[];
}

/** Returns whether any of them can be suggested. */
async function fetchRecipes({ source, database, pause, random }: Visit, { types, count }: Question) {
  const taken = new Set(await database.knownSlugs());
  let calls = 0;
  const call = async <T>(ask: () => Promise<T>): Promise<T> => {
    calls += 1;
    await pause();
    return ask();
  };
  const searchFor = async (type: CountedType, [search, ...next]: readonly Search[]): Promise<readonly Hits[]> =>
    search ? [{ type, slugs: await call(() => source.search(search)), next }] : [];
  let hits: readonly Hits[] = [];
  for (const type of types) hits = [...hits, ...(await searchFor(type, searchesInTurn(type, random())))];

  let left = count;
  while (calls < maxCalls && left > 0) {
    // One of each kind in turn.
    const [first, ...others] = hits;
    if (!first) break;
    const slug = anyOf(first.slugs.filter((each) => !taken.has(each)), random);
    if (slug === undefined) {
      hits = [...(await searchFor(first.type, first.next)), ...others];
      continue;
    }
    hits = [...others, first];
    taken.add(slug);
    left -= Number(await isUseful(await call(() => source.recipe(slug)), { database, types }));
  }
  return left < count;
}

const anyOf = (slugs: readonly string[], random: Visit["random"]): string | undefined => slugs[Math.floor(random() * slugs.length)];

/** Saves it first. One at a time, since the calls are already used if the next one fails. */
async function isUseful(recipe: OnlineRecipe | undefined, { database, types }: Pick<Visit, "database"> & Pick<Question, "types">): Promise<boolean> {
  if (!recipe) return false;
  const toSave = withRows(recipe);
  const isAdded = await database.save(toSave);
  return isAdded && canBeSuggested(toSave.ingredients) && types.some((type) => suggestedTags(toSave).includes(type));
}

const withRows = ({ url, rows, ...recipe }: OnlineRecipe): RecipeToSave => ({ ...recipe, source_url: url, ingredients: rows.map(savedRow) });
