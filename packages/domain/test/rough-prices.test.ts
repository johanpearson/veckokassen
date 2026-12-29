import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { type AmountRow, parseIngredient, type PlannableRecipe, purchaseIn, recipeCost, shoppingList, type ShoppingRow, suggest, unitNames } from "../src/index.ts";
import { estimatedPrices } from "../src/prices.ts";
import { roughPrice } from "../src/rough-prices.ts";

function row(original: string): AmountRow {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return { status: "unsure", original };
  return { status: "clear", original, item: parsed.items.join(parsed.pick === "one" ? " eller " : " och "), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const clearRows = (rows: readonly AmountRow[]) => rows.flatMap((each) => (each.status === "clear" ? [each] : []));
const purchaseFor = (original: string) => shoppingList(clearRows([row(original)])).map((item) => purchaseIn(item))[0];

test.each([
  ["lammfärs", "500 g lammfärs", 90],
  ["en ost som bara slutar på ost", "250 g västerbottensost", 27.5],
  ["portionsbitar", "4 portionsbitar lax", 110],
  ["en smak efter med", "2 dl crème fraiche med vitlök", 15],
  ["det första av två val", "250 g smör eller margarin", 30],
  ["en krydda som inte finns i listan", "1 krm dragon", 0.46],
  ["dl av något som annars köps i kruka", "1 dl hackad persilja", 10],
])("BR-6-C en vara utan egen rad i prislistan får ett ungefärligt pris efter vad den är: %s", (_name, original, kronor) => {
  expect(purchaseFor(original)?.used).toBeCloseTo(kronor, 1);
});

test("BR-6-C det ungefärliga priset är märkt som uppskattat, och mjöl är inte öl", () => {
  expect(purchaseFor("500 g lammfärs")).toMatchObject({ kind: "estimated", isRough: true, packs: 1, kronor: 90 });
  expect(roughPrice("dinkelmjöl")?.kronor).toBe(25);
});

test.each(["1 drakfrukt", "200 g xylofon", "2 msk öländska"])("BR-6-C en vara som appen inte vet vad det är får inget pris: %s", (original) => {
  expect(purchaseFor(original)?.used).toBeUndefined();
});

test("BR-6-C en vara i prislistan har samma förpackning och pris när bara omräkningen är ungefärlig", () => {
  const facts = (price: ReturnType<typeof roughPrice>) => [price?.pack, price?.kronor];
  const names = [...estimatedPrices.keys()];
  expect(names.map((name) => [name, ...facts(roughPrice(name))])).toEqual(names.map((name) => [name, ...facts(estimatedPrices.get(name))]));
});

/** Whole made up recipes with rows as on the web, see recipe-rows.txt. */
const webRecipes = ["recipe-rows.txt", "recipe-rows-held-out.txt"]
  .flatMap((file) => readFileSync(new URL(file, import.meta.url), "utf8").trimEnd().split("\n\n"))
  .map((text) => text.split("\n").slice(1).map((line) => row(line.split(" => ")[0] ?? "")));

test("BR-5-B minst 90 procent av recepten från nätet får pris på alla varor", () => {
  const priced = webRecipes.filter((ingredients) => recipeCost({ servings: 4, ingredients }, 4).withoutPrice === 0);
  expect(priced.length / webRecipes.length).toBeGreaterThanOrEqual(0.9);
});

const free = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const recipe = (id: string, rows: readonly string[]): PlannableRecipe => ({ id, tags: ["annat"], minutes: 45, servings: 4, ingredients: rows.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined });
const cheapWeek = ({ recipes, dinners, seed = 1 }: { readonly recipes: readonly PlannableRecipe[]; readonly dinners: number; readonly seed?: number }) => {
  const found = suggest({ recipes, dinners, frequencies: free, styles, exclusions: { allergies: [], dislikes: [] }, seed, priceLevel: "cheapest", portions: 4, lunchboxes: 0 });
  if (found === "tooFew") throw new Error("Ingen vecka");
  return found.week.toSorted();
};

const dear = [
  recipe("boeuf bourguignon", ["1 kg nötkött", "150 g pancetta", "4 dl rödvin", "4 dl oxbuljong", "250 g svamp", "8 schalottenlökar", "1 knippa timjan"]),
  recipe("lax i ugn", ["600 g laxsida", "2 dl crème fraiche med dill", "1 knippe sparris", "800 g färskpotatis"]),
  recipe("entrecote", ["800 g entrecôte", "800 g potatis", "1 dl aioli"]),
];
const cheap = [
  recipe("linssoppa", ["3 dl röda linser", "1 gul lök", "2 morötter", "1 burk krossade tomater", "1 grönsaksbuljongtärning"]),
  recipe("korvgryta", ["400 g falukorv", "1 gul lök", "2 dl ris", "1 burk krossade tomater"]),
  recipe("raggmunk", ["1 kg potatis", "3 dl vetemjöl", "6 dl mjölk", "1 ägg", "300 g stekfläsk"]),
];

test("BR-5-B så billigt som möjligt väljer inte dyra recept, även när alla har varor som inte finns i prislistan", () => {
  // Each has a ware that is unknown, so that no recipe has a price for all.
  const all = [...dear, ...cheap].map((each) => ({ ...each, ingredients: [...each.ingredients, row("1 msk xylofon")] }));
  for (const seed of [1, 2, 3, 4, 5]) expect(cheapWeek({ recipes: all, dinners: 3, seed })).toEqual(["korvgryta", "linssoppa", "raggmunk"]);
});

test("BR-5-B en vecka med rätter som delar förpackningar går före en där varje rätt är billig men öppnar egna", () => {
  // The noodles use more by the portion, but the second dish needs no more packages.
  const sharing = ["nudlar 1", "nudlar 2"].map((id) => recipe(id, ["125 g risnudlar", "200 g salladskål", "50 ml ostronsås"]));
  const alone = [recipe("ensam 1", ["125 g gnocchi", "50 ml teriyakisås"]), recipe("ensam 2", ["125 g ravioli", "50 ml pepparsås"])];
  expect(cheapWeek({ recipes: [...alone, ...sharing], dinners: 2 })).toEqual(["nudlar 1", "nudlar 2"]);
});

test("BR-7-B varje enhet går att räkna om, så att inget pris saknas för en vara som appen känner igen", () => {
  const rows: ShoppingRow[] = ["lammfärs", "sås", "mynta", "kikärtor"].flatMap((item) => unitNames.map((unit) => ({ item, amount: 2, unit })));
  expect(rows.filter((each) => shoppingList([each]).some((item) => !((purchaseIn(item)?.kronor ?? 0) > 0)))).toEqual([]);
});
