import { canBeSuggested, type CountedType, countedTypes, hasFoodType, suggestedTags } from "@veckokassen/domain";
import { type Connection, type OnlineRecipe, receptApi } from "@veckokassen/recipe-sources";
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
/** Recipes that can be suggested. One with an unsure row cannot, and then another one is fetched. */
const wanted = 4;

/** The answers are described in docs/plan/plan.json, interface receptapi. Nothing is logged. */
export async function askReceptApi(request: Request, { accessOf, key, databaseFor, fetch, ...others }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  const types = readTypes(await request.json().catch(() => null));
  if (!types) return new Response(null, { status: 400 });
  if (!key) return Response.json({ problem: "noKey" });
  const problem = await visitReceptApi({ ...others, source: receptApi({ key, fetch }), database: databaseFor(request) }, types);
  return Response.json({ ...(problem && { problem }) });
}

function readTypes(body: unknown): readonly CountedType[] | undefined {
  const { types } = Object(body);
  if (!Array.isArray(types)) return undefined;
  const known = countedTypes.filter((type) => types.includes(type));
  const isUsable = known.length > 0 && known.length <= maxTypes;
  return isUsable && known.length === types.length ? known : undefined;
}

/** Returns why the visit ended early. */
async function visitReceptApi(visit: Visit, types: readonly CountedType[]) {
  const { database } = visit;
  const claim = await database.claim(maxCalls);
  if (claim !== "free") return claim;
  let isAnyUseful: boolean;
  try {
    isAnyUseful = await fetchRecipes(visit, types);
  } catch (error) {
    return endFailedVisit(error, database.release);
  }
  await database.release({});
  return isAnyUseful ? undefined : "nothing";
}

/** Returns whether any of them can be suggested. */
async function fetchRecipes({ source, database, pause, random }: Visit, types: readonly CountedType[]) {
  const taken = new Set(await database.knownSlugs());
  const found: string[][] = [];
  for (const type of types) {
    await pause();
    found.push([...(await source.search(type))]);
  }
  let left = wanted;
  for (let call = types.length; call < maxCalls && left > 0; call += 1) {
    const slug = takeOne(found, taken, random);
    if (slug === undefined) break;
    await pause();
    const recipe = await source.recipe(slug);
    if (!recipe) continue;
    const toSave = withRows(recipe);
    // One at a time, since the calls are already used if the next one fails.
    const isAdded = await database.save(toSave);
    if (isAdded && isUseful(toSave)) left -= 1;
  }
  return left < wanted;
}

/** Any of those that are left in the first list, which then goes last. */
function takeOne(lists: string[][], taken: Set<string>, random: () => number): string | undefined {
  for (let tries = lists.length; tries > 0; tries -= 1) {
    const list = lists.shift()?.filter((slug) => !taken.has(slug)) ?? [];
    lists.push(list);
    const slug = list[Math.floor(random() * list.length)];
    if (slug === undefined) continue;
    taken.add(slug);
    return slug;
  }
  return undefined;
}

const withRows = ({ url, rows, ...recipe }: OnlineRecipe): RecipeToSave => ({ ...recipe, source_url: url, ingredients: rows.map(savedRow) });

const isUseful = (recipe: RecipeToSave) => canBeSuggested(recipe.ingredients) && hasFoodType(suggestedTags(recipe));
