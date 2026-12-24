/** Covers the well, so that what goes into it only shows on top. */
export type PlateBase = "gratin" | "pie" | "pancakes" | "pizza" | "tortilla";

export interface Dish {
  readonly base?: PlateBase;
  /** "wet" has a sauce that fills the plate, "mixed" is stirred together, and in a "bowl" everything has a part of its own. */
  readonly kind: "wet" | "mixed" | "bowl" | "base" | "plain";
}

const wet =
  /(?:soppa|gryta|curry|stuvning|stroganoff|kalops|bourguignon|gulasch|ragu|risotto|tikka|korma|masala|butter chicken)(?:n|en)?(?![\p{L}])|chili (?:con|sin) carne|chili(?![\p{L}])/iu;
const bowl = /bowl|sallad(?:en)?(?![\p{L}])|skål(?![\p{L}])/iu;
const mixed = /wok|(?:^|[ \p{L}])plåt(?:en)?(?![\p{L}])|pytt|stekt ris|fajitas|paella|one pot/iu;
const bases: readonly [PlateBase, RegExp][] = [
  ["gratin", /lasagne|moussaka|gratäng|cannelloni/iu],
  ["pie", /paj(?:en|er)?(?![\p{L}])|quiche/iu],
  ["pancakes", /pannkak|raggmunk|plättar|crêpes/iu],
  ["pizza", /pizza/iu],
];
const bread = /tortilla|pitabröd/iu;

/** What kind of dish it is. Only the title says so, since a soup and a gratin can have the same ingredients. */
export function dishFor(title: string, ingredients: readonly { readonly name: string }[]): Dish {
  // What comes after "med" is served beside: "Biffar med tomatsallad".
  const [name = ""] = title.split(/ med /u);
  const base = bases.find(([, words]) => words.test(name))?.[0];
  if (base) return { base, kind: "base" };
  if (wet.test(name) || /tomatsås/iu.test(title)) return { kind: "wet" };
  if (bowl.test(name)) return { kind: "bowl" };
  if (ingredients.some((ingredient) => bread.test(ingredient.name))) return { base: "tortilla", kind: "base" };
  return { kind: mixed.test(title) ? "mixed" : "plain" };
}
