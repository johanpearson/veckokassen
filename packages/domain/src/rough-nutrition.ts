import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { byEnding } from "./by-ending.ts";
import { eatenShare, isDry, type Span } from "./eaten-share.ts";
import { foodTable } from "./foods.ts";
import { isLeftOutWare, wareTable } from "./nutrition-wares.ts";
import { namesOfProducts, productFor } from "./products.ts";
import { type NutritionWare, readWares } from "./read-wares.ts";
import { roughGrams } from "./rough-grams.ts";
import { roughWareTable } from "./rough-nutrition-wares.ts";
import { usualGrams } from "./usual-weights.ts";

export interface Eaten extends Pick<NutritionWare, "perGram" | "similarTo"> {
  readonly grams: Span;
}

interface RoughRow {
  /** In lower case. */
  readonly name: string;
  readonly original: string;
  readonly quantity: Quantity | undefined;
  readonly servings: number;
}

const exact = readWares({ wares: wareTable, foods: foodTable });
const wares = new Map<string, NutritionWare>([
  ...exact,
  ...namesOfProducts.flatMap((name) => {
    const ware = exact.get(name) ?? exact.get(productFor(name)?.name ?? "");
    return ware ? [[name, ware] as const] : [];
  }),
  ...readWares({ wares: roughWareTable, foods: foodTable }),
]);
const kindOf = byEnding(wares.keys());

/** They have next to no energy, also in a large amount. */
const isSeasoning = (name: string) => /(?:buljong|buljongtärning(?:ar)?|fond|krydda|kryddor|kryddmix|mynta|basilikablad|örter|chiliflingor|jäst|currypasta|chilipasta|miso|misopasta)$/u.test(name) || isLeftOutWare(name);

/** In grams, of what is served or fried with, for one portion. Rice, pasta and bread can be all of what is eaten beside. */
function mostWithoutAmount(ware: NutritionWare): number {
  if (isDry(ware)) return 80;
  const isNut = ware.perGram.protein > 0.1;
  return ware.perGram.kcal > 6 && !isNut ? 8 : 40;
}
/** An unknown ware that is not more than this in a portion is left out and named, as spices are. */
const mostUnknown = 15;

/** What is known about the ware or its kind. For "smör eller margarin" it is the first that is known. */
function find(name: string) {
  const [kind] = name.split(" eller ").flatMap((each) => kindOf(each) ?? []);
  const ware = kind === undefined ? undefined : wares.get(kind);
  return kind !== undefined && ware ? { kind, ware, similarTo: kind === name ? ware.similarTo : kind } : undefined;
}

/** How much is eaten of a ware that is not certain. "leftOut" is too little to matter, and "unknown" could be anything. */
export function roughlyEaten(row: RoughRow): Eaten | "leftOut" | "unknown" {
  const { name, quantity, servings } = row;
  if (isSeasoning(name)) return "leftOut";
  const found = find(name);
  if (!found) return isLittle(quantity, servings) ? "leftOut" : "unknown";
  const { kind, ware, similarTo } = found;
  const { perGram } = ware;
  if (!quantity) return { perGram, similarTo, grams: [0, mostWithoutAmount(ware) * servings] };
  const grams = roughGrams(quantity, { ...ware, name: kind }) * ware.edible;
  const [least, most] = eatenShare(row.original.toLowerCase().replace(kind, ""), ware);
  return Number.isNaN(grams) ? "unknown" : { perGram, similarTo, grams: [grams * least, grams * most] };
}

/** Of a row that was skipped when the recipe was saved. Only something known that is served beside, without an amount, can be counted. */
export function roughlyBeside({ original, servings }: Pick<RoughRow, "original" | "servings">): Eaten | "leftOut" | "unknown" {
  const name = /^([^\d]+) till servering$/u.exec(original.trim().toLowerCase())?.[1];
  const isKnown = name !== undefined && (isSeasoning(name) || !!find(name));
  return isKnown ? roughlyEaten({ name, original, quantity: undefined, servings }) : "unknown";
}

function isLittle(quantity: Quantity | undefined, servings: number): boolean {
  const grams = quantity ? usualGrams(inBaseUnit(quantity)) : 0;
  return grams !== undefined && grams <= mostUnknown * servings;
}
