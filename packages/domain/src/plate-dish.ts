/** Covers the well, so that what goes into it only shows on top. */
export type PlateBase = "gratin" | "pie" | "pancakes" | "pizza" | "tortilla";

/** "wet" has a sauce that fills the plate, "mixed" is stirred together, and in a "bowl" everything has a part of its own. */
export type Dish = { readonly kind: "wet" | "mixed" | "bowl" | "plain" } | { readonly kind: "base"; readonly base: PlateBase };

const wet =
  /(?:soppa|gryta|curry|currysås|stuvning|stroganoff|kalops|bourguignon|gulasch|ragu|risotto|tikka|korma|masala|dal|chili)(?:n|en)?(?![-\p{L}])|butter chicken|chili (?:con|sin) carne|ramen|minestrone|borsjtj|tom kha|coq au vin|shakshuka|i tomatsås/iu;
const bowl = /bowl|sallad(?:en)?(?![\p{L}])|skål(?![\p{L}])/iu;
const mixed = /wok|(?:^|[ \p{L}])plåt(?:en)?(?![\p{L}])|pytt|stekt ris|fajitas|paella|one pot/iu;
const bases: readonly [PlateBase, RegExp][] = [
  ["gratin", /lasagne|moussaka|gratäng|cannelloni/iu],
  ["pie", /paj(?:en|er)?(?![\p{L}])|quiche/iu],
  ["pancakes", /pannkak|raggmunk|plättar|crêpes/iu],
  ["pizza", /pizza/iu],
];
const bread = /tortilla(?!chips)|pitabröd|tacoskal/iu;

const isPastaInTomatoSauce = (title: string) => /pasta/iu.test(title) && /tomatsås/iu.test(title);

/** What kind of dish it is. Only the title says so, since a soup and a gratin can have the same ingredients. */
export function dishFor(title: string, ingredients: readonly { readonly name: string }[]): Dish {
  // What comes after "med" is mostly served beside: "Biffar med tomatsallad".
  const [name = ""] = title.split(/ med /u);
  if (wet.test(name) || isPastaInTomatoSauce(title)) return { kind: "wet" };
  if (bowl.test(name)) return { kind: "bowl" };
  const base = bases.find(([, words]) => words.test(name))?.[0];
  if (base) return { base, kind: "base" };
  if (ingredients.some((ingredient) => bread.test(ingredient.name))) return { base: "tortilla", kind: "base" };
  return { kind: mixed.test(title) ? "mixed" : "plain" };
}
