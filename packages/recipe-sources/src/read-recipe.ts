import { jsonLdNodes, type JsonNode } from "./json-ld.ts";
import { plainText } from "./plain-text.ts";

/** What the page says. null when it does not say. */
export interface PageRecipe {
  readonly title: string | null;
  readonly ingredients: readonly string[];
  readonly minutes: number | null;
  readonly servings: number | null;
}

/** Reads schema.org/Recipe from JSON-LD. undefined when the page has no recipe with ingredients. */
export function readRecipe(html: string): PageRecipe | undefined {
  return jsonLdNodes(html)
    .filter(isRecipe)
    .map(toRecipe)
    .find(({ ingredients }) => ingredients.length > 0);
}

const asList = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [value]);

const isRecipe = (node: JsonNode) => asList(node["@type"]).some((type) => /^(?:https?:\/\/schema\.org\/)?recipe$/i.test(String(type)));

const toRecipe = (node: JsonNode): PageRecipe => ({
  title: plainText(node.name) || null,
  ingredients: asList(node.recipeIngredient)
    .flatMap((rows) => (typeof rows === "string" ? rows.split("\n") : []))
    .map(plainText)
    .filter(Boolean),
  minutes: minutes(node.totalTime) ?? sum(minutes(node.prepTime), minutes(node.cookTime)),
  servings: asList(node.recipeYield).map(servings).find((found) => found !== null) ?? null,
});

/** Only one of them would make the recipe look faster than it is. */
const sum = (preparation: number | null, cooking: number | null) => (preparation !== null && cooking !== null ? preparation + cooking : null);

const duration = /^P(?:0Y)?(?:0M)?(?:(\d{1,3})D)?(?:T(?:(\d{1,4})H)?(?:(\d{1,5})M)?(?:[\d.]{1,9}S)?)?$/i;

function minutes(written: unknown): number | null {
  const [, days = 0, hours = 0, rest = 0] = duration.exec(plainText(written)) ?? [];
  return Number(days) * 24 * 60 + Number(hours) * 60 + Number(rest) || null;
}

/** "12 bullar" says nothing about how many it feeds. A range gives its lowest number, so that there is enough food. */
function servings(written: unknown): number | null {
  const [, bare, counted] = /^(\d{1,3})(?: ?[-–] ?\d{1,3})?$|(?<!\d)(\d{1,3})(?: ?[-–] ?\d{1,3})? (?:port|pers|serv)/i.exec(plainText(written)) ?? [];
  return Number(bare ?? counted) || null;
}
