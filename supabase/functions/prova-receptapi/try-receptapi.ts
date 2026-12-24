import type { Access } from "../_shared/access.ts";
import { type Connection, receptApi, Stopped } from "./ask-receptapi.ts";
import { readList, readRecipe, type TriedRecipe } from "./read-answer.ts";

export interface Surroundings extends Omit<Connection, "key"> {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly key: string | undefined;
}

// One of each way to search. Four times five is the 20 recipes that the trial may fetch.
const searches = ["tag=vegetariskt", "ingredient=kyckling", "ingredient=lax", "q=nötfärs"].map((filter) => `category=huvudratt&${filter}`);
const recipesPerSearch = 5;

/** The trial in issue 62. Nothing is saved or logged. */
export async function tryReceptApi(request: Request, { accessOf, key, ...connection }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  if (!key) return new Response(null, { status: 501 });
  return Response.json(await fetchSample({ ...connection, key }));
}

/** The first answer that is not a success ends it, so that we never try to get past a block. */
async function fetchSample(connection: Connection) {
  const { ask, usage } = receptApi(connection);
  const sample = { searches: Array<{ query: string; total: number }>(), recipes: Array<TriedRecipe>() };
  try {
    const slugs = new Set<string>();
    for (const query of searches) {
      const listed = await ask(`/recipes?${encodeURI(query)}&limit=${recipesPerSearch}`, readList);
      sample.searches.push({ query, total: listed.total });
      for (const slug of listed.slugs.slice(0, recipesPerSearch)) slugs.add(slug);
    }
    for (const slug of slugs) sample.recipes.push(await ask(`/recipes/${encodeURIComponent(slug)}`, readRecipe));
  } catch (error) {
    return { ...sample, ...usage, stopped: { status: error instanceof Stopped ? error.status : null } };
  }
  return { ...sample, ...usage, stopped: null };
}
