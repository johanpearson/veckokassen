import { describe, expect, test } from "vitest";
import { costIn, type Frequencies, forPortions, parseIngredient, type PlannableRecipe, type ShoppingRow, shoppingList, suggest, type SuggestionRequest } from "../src/index.ts";

function row(original: string): PlannableRecipe["ingredients"][number] {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(original);
  return { status: "clear", original, item: parsed.items[0] ?? "", amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const recipe = (id: string, ingredients: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: ingredients.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({ recipes: [], dinners: 3, frequencies: free, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "budget", portions: 2, lunchboxes: 0, ...changes });
function weekOf(changes: Partial<SuggestionRequest>): readonly string[] {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer.week.toSorted();
}
/** What the shopping list says that the week costs. */
const sumOf = (ids: readonly string[], recipes: readonly PlannableRecipe[]) => costIn(shoppingList(recipes.filter(({ id }) => ids.includes(id)).flatMap((each) => forPortions(each, 2) as readonly ShoppingRow[]))).toBuy;

// 140, 100, 95 and 90 kr.
const dear = [recipe("högrev", ["1 kg högrev"]), recipe("lax", ["500 g laxfilé"]), recipe("lövbiff", ["500 g lövbiff"]), recipe("karré", ["1 kg fläskkarré"])];
// 15, 15, 12 and 10 kr.
const cheap = [recipe("pasta", ["500 g pasta"]), recipe("lök", ["1 kg gul lök"]), recipe("majs", ["1 burk majs"]), recipe("kikärtor", ["1 burk kikärtor"])];
const seeds = Array.from({ length: 12 }, (_, index) => index + 1);
const names = (recipes: readonly PlannableRecipe[]) => recipes.map(({ id }) => id);

describe("BR-5-C med en budget", () => {
  test("är veckan samma som när priset inte spelar någon roll, när den ryms", () => {
    const recipes = [...dear, ...cheap].map((each, index) => ({ ...each, isSaved: index % 3 === 0, isNew: index % 3 === 1 }));
    for (const seed of seeds) expect(weekOf({ recipes, budget: 5000, seed })).toEqual(weekOf({ recipes, priceLevel: "any", seed }));
  });

  test("byts bara så många rätter som behövs", () => {
    const recipes = [...dear, ...cheap.slice(0, 1)];
    // Without the pasta the cheapest is 285 kr, and with it any week is at most 255 kr.
    for (const seed of seeds) {
      const [free, held] = [weekOf({ recipes, priceLevel: "any", seed }), weekOf({ recipes, budget: 284, seed })];
      expect(held).toContain("pasta");
      expect(held.filter((id) => !free.includes(id)).length).toBeLessThanOrEqual(1);
    }
  });

  test("siktar veckan på 90 procent av budgeten, men går upp till hela om det behövs", () => {
    const recipes = [recipe("nittio", ["1 kg fläskkarré"]), recipe("hundra", ["500 g laxfilé"])];
    for (const seed of seeds) {
      expect(weekOf({ recipes, dinners: 1, budget: 100, seed })).toEqual(["nittio"]);
      expect(weekOf({ recipes: recipes.slice(1), dinners: 1, budget: 100, seed })).toEqual(["hundra"]);
      expect(weekOf({ recipes, dinners: 1, budget: 95, seed })).toEqual(["nittio"]);
    }
  });

  test("ger en hög och en låg budget olika veckor, och en ny vecka en annan blandning inom samma budget", () => {
    const recipes = [...dear, ...cheap];
    const weeks = (budget: number) => seeds.map((seed) => weekOf({ recipes, budget, seed }));
    for (const week of weeks(130)) expect(sumOf(week, recipes)).toBeLessThanOrEqual(117);
    expect(weeks(130)).not.toEqual(weeks(1000));
    for (const budget of [130, 1000]) expect(new Set(weeks(budget).map(String)).size).toBeGreaterThan(3);
  });

  test("byts en rätt med hjärta hellre mot en annan med hjärta", () => {
    const recipes = [recipe("högrev", ["1 kg högrev"], { isSaved: true }), recipe("lök", ["1 kg gul lök"], { isSaved: true }), ...cheap.filter(({ id }) => id !== "lök"), recipe("lax", ["500 g laxfilé"])];
    for (const seed of seeds) expect(weekOf({ recipes, dinners: 2, budget: 100, seed })).toContain("lök");
  });
});

describe("BR-5-C summan mot budgeten räknas som inköpslistans", () => {
  const recipes = [recipe("lite lax", ["500 g laxfilé"]), recipe("ris", ["100 g ris"])];

  test("med butikens pris", () => {
    const price = { ware: "laxfilé", amount: 500, unit: "g" as const, price: 20, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
    const fish = recipes.slice(0, 1).concat(recipe("högrev", ["1 kg högrev"]));
    for (const seed of seeds) expect(weekOf({ recipes: fish, dinners: 1, budget: 25, seed, store: { hasCard: false, prices: [price] } })).toEqual(["lite lax"]);
  });

  test("med matlådorna", () => {
    // For two the pasta is one bag of 15 kr, and with six lunch boxes four bags. The rice is one bag of 28 kr either way.
    const both = [recipe("pasta", ["500 g pasta"]), recipe("ris", ["100 g ris"])];
    for (const seed of seeds) {
      expect(weekOf({ recipes: both, dinners: 1, budget: 20, seed })).toEqual(["pasta"]);
      expect(weekOf({ recipes: both, dinners: 1, budget: 35, seed, lunchboxes: 6 })).toEqual(["ris"]);
    }
  });
});

test("BR-5-C i slumpade receptbanker byts nästan alltid så få rätter som det går, och en vecka som ryms hittas alltid", () => {
  let more = 0;
  for (const seed of Array.from({ length: 40 }, (_, index) => index + 1)) {
    const wares = [...dear, ...cheap].map(({ ingredients }) => ingredients[0]?.original ?? "");
    const recipes = Array.from({ length: 9 }, (_, index) => recipe(String.fromCodePoint(97 + index), [wares[(index * seed) % 8] ?? "", wares[(index + seed * 3) % 8] ?? ""]));
    const all = recipes.flatMap((a, i) => recipes.slice(i + 1).flatMap((b, j) => recipes.slice(i + j + 2).map((c) => names([a, b, c]))));
    const budget = 120 + (seed % 5) * 60;
    const held = weekOf({ recipes, budget, seed });
    // At most two with the same main ware goes before the price, so only weeks that are as good as the varied one count.
    const varied = weekOf({ recipes, priceLevel: "any", seed });
    const changesIn = (week: readonly string[]) => week.filter((id) => !varied.includes(id)).length;
    const fitting = all.filter((week) => sumOf(week, recipes) <= budget * 0.9);
    if (fitting.length === 0) continue;
    expect(sumOf(held, recipes)).toBeLessThanOrEqual(budget);
    if (changesIn(held) > Math.min(...fitting.map(changesIn))) more += 1;
  }
  expect(more).toBeLessThanOrEqual(4);
});

describe("BR-5-C startpaketet räddar en budget", () => {
  const reserve = cheap.map((each) => ({ ...each, isReserve: true }));

  test("men bara med så många recept som behövs", () => {
    for (const seed of seeds) {
      const inWeek = (budget: number) => weekOf({ recipes: [...dear, ...reserve], budget, seed }).filter((id) => names(reserve).includes(id)).length;
      expect([1000, 290, 280, 200, 120, 60].map(inWeek)).toEqual([0, 0, 1, 1, 2, 3]);
    }
  });

  test("och ryms ingen vecka alls blir det den billigaste", () => {
    for (const seed of seeds) {
      const recipes = [...dear, ...reserve];
      // The onions cost as much as the pasta.
      expect(sumOf(weekOf({ recipes, budget: 20, seed }), recipes)).toBe(37);
      expect(sumOf(weekOf({ recipes: dear, budget: 20, seed }), dear)).toBe(285);
    }
  });
});
