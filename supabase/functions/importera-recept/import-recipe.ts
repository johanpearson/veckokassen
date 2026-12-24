import { nameOf, type ParsedIngredient, parseIngredient } from "@veckokassen/domain";
import { readRecipe } from "@veckokassen/recipe-sources";
import type { Access } from "../_shared/access.ts";
import type { FetchedPage } from "./page.ts";

export interface Surroundings {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly fetchPage: (link: string) => Promise<FetchedPage>;
}

/** The answers are described in docs/plan/plan.json, interface importera-lank. */
export async function importRecipe(request: Request, { accessOf, fetchPage }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  const link = await linkIn(request);
  const page: FetchedPage = link === undefined ? { kind: "invalid-link" } : await fetchPage(link);
  if (page.kind !== "page") return new Response(null, { status: page.kind === "invalid-link" ? 400 : 502 });
  const recipe = readRecipe(page.html);
  if (!recipe) return new Response(null, { status: 422 });
  return Response.json({ ...recipe, url: page.url, ingredients: recipe.ingredients.map((row) => toAnswer(parseIngredient(row))) });
}

async function linkIn(request: Request): Promise<string | undefined> {
  const body: unknown = await request.json().catch(() => undefined);
  const { url } = Object(body);
  return typeof url === "string" ? url : undefined;
}

function toAnswer(ingredient: ParsedIngredient) {
  const { original, confident } = ingredient;
  if (!confident) return { original, confident, item: null, amount: null, unit: null, notes: [] };
  return { original, confident, item: nameOf(ingredient), amount: ingredient.quantity?.amount ?? null, unit: ingredient.quantity?.unit ?? null, notes: ingredient.notes };
}
