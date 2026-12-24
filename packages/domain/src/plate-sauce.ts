import type { PlateIngredient } from "./plate-foods.ts";

export type PlateSauce = "green" | "yellowPea" | "curry" | "tomatoCream" | "tomato" | "cream" | "gravy" | "broth";

const greens = /(?:spenat|broccoli|nässel|grönkåls|ärt|sparris)[\p{L}]*soppa/iu;

/** The color of a soup or a stew. The first that fits wins. */
export function sauceFor(title: string, ingredients: readonly PlateIngredient[]): PlateSauce {
  const names = ingredients.map(({ name }) => name.toLowerCase());
  const has = (pattern: RegExp) => names.some((name) => pattern.test(name));
  const isCreamy = has(/grädde|crème fraiche/u);
  const hasTomato = has(/(?:krossade|passerade|hela) (?:körsbärs)?tomater|tomater, krossade/u);
  const hasPuree = has(/tomatpuré/u);
  const sauces: readonly [PlateSauce, boolean][] = [
    ["yellowPea", has(/gula ärt/u)],
    ["green", greens.test(title)],
    ["curry", has(/kokos(?:mjölk|grädde)|^curry$|gurkmeja/u) && !hasPuree],
    ["tomatoCream", isCreamy && (hasTomato || hasPuree)],
    ["tomato", hasTomato || /chili/iu.test(title)],
    ["cream", isCreamy || has(/risottoris/u)],
    ["gravy", has(/högrev|av nöt|nötkött|nötgryt|nötfärs|kalv|rött vin/u)],
    ["tomatoCream", hasPuree],
  ];
  return sauces.find(([, fits]) => fits)?.[0] ?? "broth";
}
