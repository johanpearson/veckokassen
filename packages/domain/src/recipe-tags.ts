import { foodTypes, type TagRow, typesIn } from "./food-types.ts";
import { headingsIn } from "./headings.ts";

export const styles = ["enkel", "matlåda", "långkok"] as const;

/** The database has the same words, see supabase/tests/tags.test.ts. */
export const recipeTags = [...foodTypes, ...styles] as const;
export type RecipeTag = (typeof recipeTags)[number];

/** What a suggestion is made from. */
export interface UntaggedRecipe {
  readonly minutes: number;
  readonly ingredients: readonly TagRow[];
}

/** From the starter pack: every slow recipe takes two hours. A stew may be quicker, but a moussaka and a whole chicken take 90 minutes without being slow food. */
const minSlowMinutes = 120;
const minStewMinutes = 90;
const stewMeat = /(?<!\p{L})(?:högrev|(?:nöt|kalv|ox|lamm|fläsk|ren|älg|vilt|hjort|rådjurs|vildsvins)(?:kött|bog|lägg|bringa|karré|grytbitar)|grytkött|grytbitar|oxsvans|fransyska|karré)(?!\p{L})/iu;
const isStewMeat = (row: TagRow) => row.status === "clear" && stewMeat.test(row.item);

/** Most in the starter pack with so few ingredients are simple. */
const maxSimpleRows = 9;

/** A guess for the person to change. It has no kind of food when that is unsure. A good lunch box cannot be told from the ingredients. */
export function suggestedTags({ minutes, ingredients }: UntaggedRecipe): readonly RecipeTag[] {
  if (ingredients.length === 0) return [];
  const areHeadings = headingsIn(ingredients.map(({ original }) => original));
  const rows = ingredients.filter(({ status }, index) => status !== "skipped" || !areHeadings[index]);
  const isSimple = rows.filter(({ status }) => status !== "skipped").length <= maxSimpleRows;
  const isSlow = minutes >= (rows.some(isStewMeat) ? minStewMinutes : minSlowMinutes);
  return [...typesIn(rows), ...(isSimple ? (["enkel"] as const) : []), ...(isSlow ? (["långkok"] as const) : [])];
}
