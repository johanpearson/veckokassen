import { jsonLdNodes, type JsonNode } from "./json-ld.ts";
import { plainText } from "./plain-text.ts";
import { readServings } from "./servings.ts";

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

const isRecipe = (node: JsonNode) => asList(node["@type"]).some((type) => /(?:^|[/:])recipe$/i.test(String(type)));

const toRecipe = (node: JsonNode): PageRecipe => ({
  title: plainText(node.name) || null,
  ingredients: [node.recipeIngredient].flat(Infinity).flatMap(rowsIn).map(plainText).filter(Boolean),
  minutes: minutes(node.totalTime) || sum(minutes(node.prepTime), minutes(node.cookTime)) || null,
  servings: readServings(asList(node.recipeYield)),
});

/** A row in a form we do not know is kept as it is written. It becomes unsure, but nobody misses an allergen. */
function rowsIn(value: unknown): readonly string[] {
  if (!value) return [];
  const text = typeof value === "object" && "name" in value ? value.name : value;
  return typeof text === "string" ? text.split(/\n|<br ?\/?>/i) : [JSON.stringify(value)];
}

/** Only one of them would make the recipe look faster than it is. */
const sum = (preparation: number | null, cooking: number | null) => (preparation !== null && cooking !== null ? preparation + cooking : null);

const duration = /^P(?:0Y)?(?:0M)?(?:(\d{1,3})D)?(?:T(?:(\d{1,4})H)?(?:(\d{1,5})M)?(?:[\d.]{1,9}S)?)?$/i;

function minutes(written: unknown): number | null {
  const found = duration.exec(plainText(asList(written)[0]));
  if (!found) return null;
  const [, days = 0, hours = 0, rest = 0] = found;
  return Number(days) * 24 * 60 + Number(hours) * 60 + Number(rest);
}
