import { describe, expect, test } from "vitest";
import { cheaperSwaps, costIn, dishOnWeekend, forPortions, layOutWeek, lunchboxesIn, parseIngredient, type PlannableRecipe, type ShoppingRow, shoppingList, suggest, type SuggestionRequest, weekendDish } from "../src/index.ts";

function row(original: string): PlannableRecipe["ingredients"][number] {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(original);
  return { status: "clear", original, item: parsed.items[0] ?? "", amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const recipe = (id: string, ingredients: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: ingredients.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });

// 140, 100, 95 and 90 kr.
const dear = [recipe("högrev", ["1 kg högrev"]), recipe("lax", ["500 g laxfilé"]), recipe("lövbiff", ["500 g lövbiff"]), recipe("karré", ["1 kg fläskkarré"])];
// 15, 15, 12, 10 and 28 kr.
const cheap = [recipe("pasta", ["500 g pasta"]), recipe("lök", ["1 kg gul lök"]), recipe("majs", ["1 burk majs"]), recipe("kikärtor", ["1 burk kikärtor"]), recipe("ris", ["1 kg ris"])];
const recipes = [...dear, ...cheap];
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({
  recipes,
  dinners: 5,
  frequencies: { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null },
  styles: { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false },
  exclusions: { allergies: [], dislikes: [] },
  seed: 1,
  priceLevel: "cheapest",
  portions: 2,
  lunchboxes: 0,
  ...changes,
});
function weekOf(changes: Partial<SuggestionRequest>): readonly string[] {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer.week;
}
/** What the shopping list says. */
function sumOf(ids: readonly string[], { lunchboxes = 0 } = {}) {
  const { inDish } = lunchboxesIn(lunchboxes, ids.toSorted().map((id) => ({ id, isSuitable: false })));
  return costIn(shoppingList(recipes.filter(({ id }) => ids.includes(id)).flatMap((each) => forPortions(each, 2 + (inDish.get(each.id) ?? 0)) as readonly ShoppingRow[]))).toBuy;
}
const seeds = Array.from({ length: 12 }, (_, index) => index + 1);
const [mon, tue, wed, thu, fri, sat, sun] = [1, 2, 3, 4, 5, 6, 7] as const;
const wholeWeek = [mon, tue, wed, thu, fri, sat, sun];

describe("BR-5-D helgens rätt", () => {
  test("är den som väljs först när priset inte spelar någon roll, så startpaketet är reserv", () => {
    for (const seed of seeds) expect(weekendDish(requestOf({ seed }), wholeWeek)).toBe(weekOf({ priceLevel: "any", seed })[0]);
    const withReserve = recipes.map((each) => ({ ...each, isReserve: each.id !== "majs" }));
    for (const seed of seeds) expect(weekendDish(requestOf({ recipes: withReserve, seed }), wholeWeek)).toBe("majs");
  });

  test("är hellre ett långkok, när veckan hade haft ett", () => {
    const withSlow = recipes.map((each) => (each.id === "karré" ? { ...each, tags: ["vego", "långkok"] as const } : each));
    for (const seed of seeds) expect(weekendDish(requestOf({ recipes: withSlow, dinners: 7, seed, styles: { ...requestOf({}).styles, långkok: true } }), wholeWeek)).toBe("karré");
  });

  test.each([
    ["fredagens när lördag inte planeras", 5, wholeWeek, true],
    ["ingen när varken fredag eller lördag planeras", 4, wholeWeek, false],
    ["lördagens när bara helgen är kvar", 1, [sat, sun], true],
    ["ingen när bara söndag är kvar", 1, [sun], false],
  ] as const)("är %s", (_name, dinners, freeDays, isThere) => {
    for (const seed of seeds) expect(weekendDish(requestOf({ dinners, seed }), freeDays) !== undefined).toBe(isThere);
  });

  test("finns inte när ingen vecka följer valen", () => {
    expect(weekendDish(requestOf({ recipes: [] }), wholeWeek)).toBeUndefined();
  });

  test("följer de andra valen", () => {
    const exclusions = { allergies: [], dislikes: ["högrev", "laxfilé"] };
    for (const seed of seeds) expect(["högrev", "lax"]).not.toContain(weekendDish(requestOf({ exclusions, seed }), wholeWeek));
  });

  test("är lördagens rätt i en utlagd vecka, annars fredagens", () => {
    const [a, b, c] = [{ id: "a", day: fri }, { id: "b", day: sat }, { id: "c", day: sun }];
    expect([[a, b, c], [c, a], [c], []].map((dishes) => dishOnWeekend(dishes)?.id)).toEqual(["b", "a", undefined, undefined]);
  });
});

describe("BR-5-D en vecka med en dyrare rätt på helgen", () => {
  test.each([
    ["cheapest", [["kikärtor", "majs", "pasta"], ["kikärtor", "majs", "pasta"], ["kikärtor", "majs", "pasta"]]],
    ["budget", [["kikärtor", "pasta", "karré"], ["kikärtor", "pasta", "lax"], ["kikärtor", "ris", "lövbiff"]]],
  ] as const)("är densamma som före valet när det är av, med %s", (priceLevel, weeks) => {
    // From the planner as it was before the choice existed.
    expect([1, 2, 3].map((seed) => weekOf({ priceLevel, budget: 150, dinners: 3, seed }))).toEqual(weeks);
  });

  test("har så billigt som möjligt resten av veckan", () => {
    // The four cheapest are 52 kr, and those that have rice instead of one of them cost more than a tenth more.
    for (const { id } of dear) expect(weekOf({ weekendDish: id }).toSorted()).toEqual([id, "kikärtor", "lök", "majs", "pasta"].toSorted());
  });

  test("håller budgeten för resten av veckan, med matlådorna", () => {
    for (const seed of seeds) {
      // A box in the beef is a second package, and that is for the budget too.
      for (const [lunchboxes, budget] of [[0, 150], [5, 250]] as const) {
        const week = weekOf({ priceLevel: "budget", budget, seed, lunchboxes, weekendDish: "högrev" });
        expect(week).toContain("högrev");
        const [all, alone] = [sumOf(week, { lunchboxes }), sumOf(["högrev"])];
        expect(all).toBeGreaterThan(budget);
        expect(all - alone).toBeLessThanOrEqual(budget);
      }
    }
  });

  test("lägger inte matlådor i helgens rätt för att de skulle bli gratis där", () => {
    // One more box of the beef is a second package of 140 kr. The soup takes the box itself, and costs 3 kr more than the corn.
    const soup = recipe("löksoppa", ["500 g gul lök"], { tags: ["vego", "matlåda"] });
    const few = [...dear.slice(0, 1), ...cheap.slice(2, 3), soup];
    for (const priceLevel of ["cheapest", "budget"] as const) expect(weekOf({ recipes: few, dinners: 2, lunchboxes: 1, priceLevel, budget: 15, weekendDish: "högrev" })).toContain("löksoppa");
  });

  test("är samma som när priset inte spelar någon roll, när resten ryms i budgeten", () => {
    for (const seed of seeds) {
      const free = weekOf({ priceLevel: "any", seed });
      const dish = weekendDish(requestOf({ seed }), wholeWeek);
      expect(weekOf({ priceLevel: "budget", budget: 5000, seed, weekendDish: dish }).toSorted()).toEqual(free.toSorted());
    }
  });

  test("har fortfarande det valda antalet av varje mattyp", () => {
    const fish = [recipe("torsk", ["500 g torskfilé"], { tags: ["fisk"] }), recipe("sill", ["1 burk makrill i tomatsås"], { tags: ["fisk"] })];
    const frequencies = { fisk: 1, vego: null, kyckling: null, nöt: null, fläsk: null } as const;
    for (const priceLevel of ["cheapest", "budget"] as const) {
      const week = weekOf({ recipes: [...recipes, ...fish], frequencies, priceLevel, budget: 200, weekendDish: "torsk" });
      expect(week).toContain("torsk");
      expect(week).not.toContain("sill");
    }
  });
});

test("BR-5-D ett byte som sänker summan gäller aldrig helgens rätt", () => {
  const week = ["högrev", "lax", "pasta"];
  const from = ({ kept }: { readonly kept?: string } = {}) => cheaperSwaps(requestOf({ priceLevel: "budget" }), { week, kronorFor: (ids) => sumOf(ids), kept }).map((swap) => swap.from);
  expect(from()).toContain("högrev");
  expect(from({ kept: "högrev" })).not.toContain("högrev");
  expect(from({ kept: "högrev" })).toContain("lax");
});

describe("BR-5-D helgens rätt läggs på helgen", () => {
  const dishesOf = (ids: readonly string[]) => ids.map((id) => ({ id, minutes: 45, tags: (["långkok", "fisk"] as const).filter((tag) => tag === id) }));
  test.each([
    ["på lördag, även när den är fisk", ["fisk", "a", "b", "c", "d", "e", "f"], wholeWeek, { fisk: sat, a: mon, b: tue, c: wed, d: thu, e: fri, f: sun }],
    ["på fredag när lördag inte planeras", ["fisk", "a", "b", "c", "d"], wholeWeek, { fisk: fri, a: mon, b: tue, c: wed, d: thu }],
    ["på lördag före ett långkok, som får söndag", ["fisk", "långkok", "a", "b", "c"], wholeWeek, { fisk: sat, långkok: sun, a: mon, b: tue, c: wed }],
    ["bland de dagar som är kvar", ["a", "fisk"], [fri, sat, sun], { fisk: sat, a: fri }],
  ] as const)("%s", (_name, ids, freeDays, expected) => {
    expect(Object.fromEntries(layOutWeek(dishesOf(ids), freeDays, { weekendDish: "fisk" }))).toEqual(expected);
  });
});

test("BR-5-D i slumpade veckor hamnar helgens rätt där den räknas som helgens", () => {
  for (const seed of Array.from({ length: 300 }, (_, index) => index + 1)) {
    const tagged = recipes.map((each, index): PlannableRecipe => ({ ...each, tags: ["nöt", (["fisk", "långkok", "vego", "enkel"] as const)[(index * seed + (seed % 7)) % 4] ?? "vego"], minutes: (index + seed) % 3 === 0 ? 20 : 45 }));
    const [dinners, freeDays] = [1 + (seed % 7), wholeWeek.slice(seed % 5)];
    const request = requestOf({ recipes: tagged, dinners: Math.min(dinners, freeDays.length), seed });
    const kept = weekendDish(request, freeDays);
    if (!kept) continue;
    const week = weekOf({ ...request, weekendDish: kept });
    const placed = layOutWeek(week.flatMap((id) => tagged.filter((each) => each.id === id)), freeDays, { weekendDish: kept });
    expect(placed.size).toBe(week.length);
    expect(dishOnWeekend([...placed].map(([id, day]) => ({ id, day })))?.id).toBe(kept);
  }
});
