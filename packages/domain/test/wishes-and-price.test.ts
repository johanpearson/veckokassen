import { describe, expect, test } from "vitest";
import { costIn, type Frequencies, forPortions, noWishes, parseIngredient, type PlannableRecipe, replacementFor, type ShoppingRow, shoppingList, suggest, type SuggestionRequest } from "../src/index.ts";

function row(original: string): PlannableRecipe["ingredients"][number] {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(original);
  return { status: "clear", original, item: parsed.items[0] ?? "", amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const recipe = (id: string, ingredients: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: ingredients.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const simple = { tags: ["vego", "enkel"] } as const;

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const styles = { ...noWishes, enkel: true };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({ recipes: [], dinners: 1, frequencies: free, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "budget", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
const weekOf = (changes: Partial<SuggestionRequest>) => suggested(changes).week.toSorted();
/** What the shopping list says that the week costs. */
const sumOf = (ids: readonly string[], recipes: readonly PlannableRecipe[]) => costIn(shoppingList(recipes.filter(({ id }) => ids.includes(id)).flatMap((each) => forPortions(each, 2) as readonly ShoppingRow[]))).toBuy;
const wishedIn = (ids: readonly string[], recipes: readonly PlannableRecipe[]) => recipes.filter(({ id, tags }) => ids.includes(id) && tags.includes("enkel")).length;
const seeds = Array.from({ length: 12 }, (_, index) => index + 1);

// 100, 95, 15 and 12 kr.
const salmon = recipe("lax", ["500 g laxfilé"], simple);
const beef = recipe("lövbiff", ["500 g lövbiff"], simple);
const pasta = recipe("pasta", ["500 g pasta"]);
const corn = recipe("majs", ["1 burk majs"]);

describe("BR-1-C, BR-5-C budgeten går före önskemålen", () => {
  test("så veckan ryms, även om ingen rätt då är önskad", () => {
    for (const seed of seeds) {
      expect(weekOf({ recipes: [salmon, pasta], budget: 50, seed })).toEqual(["pasta"]);
      expect(weekOf({ recipes: [salmon, pasta], budget: 200, seed })).toEqual(["lax"]);
    }
  });

  test("och så många rätter som får plats är önskade", () => {
    for (const seed of seeds) {
      const week = weekOf({ recipes: [salmon, beef, pasta, corn], dinners: 2, budget: 130, seed });
      expect(wishedIn(week, [salmon, beef])).toBe(1);
      expect(sumOf(week, [salmon, beef, pasta, corn])).toBeLessThanOrEqual(117);
    }
  });

  test("men startpaketet används bara när inget annat ryms", () => {
    const starter = { ...corn, ...simple, isReserve: true };
    expect(weekOf({ recipes: [salmon, pasta, starter], budget: 50 })).toEqual(["pasta"]);
    expect(weekOf({ recipes: [salmon, starter], budget: 50 })).toEqual(["majs"]);
  });
});

describe("BR-1-C, BR-5-B så billigt som möjligt", () => {
  // 140, 148 and 164 kr.
  const near = [recipe("billigast", ["1 kg högrev"]), recipe("nästan", ["1 kg högrev", "1 st citron"]), recipe("dyrare", ["1 kg högrev", "1 st avokado", "1 st mozzarella"])];
  const wishing = (id: string) => near.map((each) => (each.id === id ? { ...each, ...simple } : each));

  test("får ett önskemål kosta högst 10 procent mer än den billigaste veckan", () => {
    expect(weekOf({ recipes: wishing("nästan"), priceLevel: "cheapest" })).toEqual(["nästan"]);
    expect(weekOf({ recipes: wishing("dyrare"), priceLevel: "cheapest" })).toEqual(["billigast"]);
  });

  test("BR-4-E gäller samma gräns för önskemål om näring", () => {
    // The potatoes are 28 kr, and the cottage cheese, which is mostly protein, 30 and 60 kr.
    const withProtein = (grams: number) => [recipe("billigast", ["900 g potatis"]), recipe("protein", [`${grams} g keso`])];
    const weekWith = (grams: number) => weekOf({ recipes: withProtein(grams), priceLevel: "cheapest", styles: { ...noWishes, proteinrik: true } });
    expect([weekWith(500), weekWith(1000)]).toEqual([["protein"], ["billigast"]]);
  });

  test("går ett önskemål före ett hjärta", () => {
    const recipes = [...wishing("nästan"), recipe("hjärtat", ["1 kg högrev"], { isSaved: true })];
    expect(weekOf({ recipes, priceLevel: "cheapest" })).toEqual(["nästan"]);
  });

  test("håller en ny vecka sig inom samma 10 procent", () => {
    expect(weekOf({ recipes: wishing("dyrare"), priceLevel: "cheapest", seenWeeks: [["billigast"]] })).toEqual(["nästan"]);
  });

  test("går önskade först bland förslagen som kostar ungefär lika mycket, sedan hjärtmärkta", () => {
    const recipes = [pasta, recipe("billigast", ["1 kg högrev"]), recipe("hjärtat", ["1 kg högrev", "1 msk olivolja"], { isSaved: true }), recipe("önskad", ["1 kg högrev", "1 st citron"], simple), recipe("för dyr", ["2 kg högrev"], simple)];
    expect(suggested({ recipes, priceLevel: "cheapest" })).toEqual({ week: ["pasta"], others: ["önskad", "hjärtat", "billigast", "för dyr"] });
  });
});

describe("BR-1-C, BR-2-C Byt", () => {
  const inWeek = [{ id: "kvar", isSuitable: false }, { id: "bort", isSuitable: false }];
  const week = [recipe("kvar", ["1 burk kikärtor"]), recipe("bort", ["1 kg högrev"])];
  const swapped = (others: readonly PlannableRecipe[], changes: Partial<SuggestionRequest>, isInWeek = true) =>
    replacementFor(requestOf({ recipes: [...week, ...others], dinners: 2, inWeek, ...changes }), { recipeId: "bort", isInWeek, taken: ["kvar"] });

  test("med en budget blir det ett önskat recept som ryms, och annars ett annat som gör det", () => {
    // The chickpeas are 10 kr, so the steak makes the week cost exactly the budget.
    expect(swapped([salmon, beef, pasta], { budget: 105 })).toBe("lövbiff");
    expect(swapped([salmon, beef, pasta], { budget: 60 })).toBe("pasta");
  });

  test("ryms inget blir det den billigaste veckan, också med startpaketet och ett hjärta på en dyrare", () => {
    expect(swapped([salmon, { ...pasta, isSaved: true }, { ...corn, isReserve: true }], { budget: 20 })).toBe("majs");
  });

  test("startpaketet väntar när något annat ryms, det ni nyss åt kommer sist, och det som ska ätas upp går inte före budgeten", () => {
    expect(swapped([pasta, { ...corn, ...simple, isReserve: true }], { budget: 60 })).toBe("pasta");
    expect(swapped([salmon, { ...pasta, weeksAgo: 1 }], { budget: 60 })).toBe("lax");
    expect(swapped([salmon, pasta], { budget: 60, useUp: ["laxfilé"] })).toBe("pasta");
    expect(swapped([salmon, pasta], { budget: 200, useUp: ["laxfilé"], styles: noWishes })).toBe("lax");
  });

  test("helgens dyrare rätt räknas inte mot budgeten", () => {
    const dear = recipe("kvar", ["2 kg högrev"]);
    const request = requestOf({ recipes: [dear, ...week.slice(1), salmon, pasta], dinners: 2, inWeek, budget: 110 });
    const swap = { recipeId: "bort", isInWeek: true, taken: ["kvar"] };
    expect(replacementFor(request, swap)).toBe("pasta");
    expect(replacementFor({ ...request, weekendDish: "kvar" }, swap)).toBe("lax");
  });

  test("så billigt som möjligt blir det ett önskat recept som kostar högst 10 procent mer per portion än det billigaste", () => {
    const [cheapest, near, far] = [recipe("billigast", ["900 g högrev"]), recipe("nära", ["950 g högrev"], simple), recipe("långt", ["1100 g högrev"], simple)];
    expect(swapped([cheapest, near, far], { priceLevel: "cheapest" })).toBe("nära");
    expect(swapped([cheapest, far], { priceLevel: "cheapest" })).toBe("billigast");
  });
});

/** Every week of three among nine made up recipes. */
function bankFor(seed: number) {
  const wares = ["1 kg högrev", "500 g laxfilé", "500 g lövbiff", "1 kg fläskkarré", "500 g pasta", "1 kg gul lök", "1 burk majs", "1 burk kikärtor"];
  const recipes = Array.from({ length: 9 }, (_, index) => recipe(String.fromCodePoint(97 + index), [wares[(index * seed) % 8] ?? "", wares[(index + seed * 3) % 8] ?? ""], (index * 7 + seed) % 3 === 0 ? simple : {}));
  const ids = recipes.map(({ id }) => id);
  return { recipes, weeks: ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b, j) => ids.slice(i + j + 2).map((c) => [a, b, c]))) };
}

test("BR-1-C i slumpade receptbanker ryms veckan i budgeten, och har nästan alltid så många önskade rätter som går", () => {
  let fewer = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const { recipes, weeks } = bankFor(seed);
    const budget = 120 + (seed % 5) * 60;
    const fitting = weeks.filter((week) => sumOf(week, recipes) <= budget * 0.9);
    if (fitting.length === 0) continue;
    const week = weekOf({ recipes, dinners: 3, budget, seed });
    expect(sumOf(week, recipes)).toBeLessThanOrEqual(budget);
    if (wishedIn(week, recipes) < Math.max(...fitting.map((each) => wishedIn(each, recipes)))) fewer += 1;
  }
  expect(fewer).toBeLessThanOrEqual(4);
});

test("BR-1-C i slumpade receptbanker kostar den billigaste veckan med önskemål högst 10 procent mer, och har nästan alltid så många som går", () => {
  let fewer = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const { recipes, weeks } = bankFor(seed);
    const most = Math.min(...weeks.map((week) => sumOf(week, recipes))) * 1.1;
    const week = weekOf({ recipes, dinners: 3, priceLevel: "cheapest", seed });
    const without = weekOf({ recipes, dinners: 3, priceLevel: "cheapest", seed, styles: { ...styles, enkel: false } });
    // At most two with the same main ware goes before the price, so the cheapest week can cost more than the cheapest of all.
    expect(sumOf(week, recipes)).toBeLessThanOrEqual(sumOf(without, recipes) * 1.1);
    if (wishedIn(week, recipes) < Math.max(0, ...weeks.filter((each) => sumOf(each, recipes) <= most).map((each) => wishedIn(each, recipes)))) fewer += 1;
  }
  expect(fewer).toBeLessThanOrEqual(4);
});

describe("BR-1-C i en stor receptbank går det inte att byta en rätt och få fler önskade", () => {
  // Sixty made up recipes from 15 to 315 kr, and about a third of them are wished for. Each has its own wares, so a week costs what its recipes do.
  const wares = [["pasta", 15], ["gul lök", 15], ["räkor", 45], ["lövbiff", 95], ["fläskkarré", 90], ["högrev", 140]] as const;
  const bank = (seed: number) => Array.from({ length: 60 }, (_, index) => {
    const pick = (step: number) => wares[(index * step + seed * (step + 1) + Math.floor(index / 7)) % wares.length]?.[0] ?? "";
    return recipe(`${index}`, [`500 g ${pick(5)}`, `${1 + (index % 3)} kg ${pick(1)}`, `${100 + ((index * 37) % 300)} g ost`], (index * 11 + seed) % 10 < 3 ? simple : {});
  });
  const pairsOf = (ids: readonly string[]) => ids.flatMap((a, index) => ids.slice(index + 1).map((b) => [a, b]));
  /** If somebody who changes any two can have more of those wished for. */
  function canHaveMore(week: readonly string[], { recipes, most }: { readonly recipes: readonly PlannableRecipe[]; readonly most: number }) {
    const wished = wishedIn(week, recipes);
    const others = pairsOf(recipes.map(({ id }) => id).filter((id) => !week.includes(id)));
    const changed = pairsOf(week).flatMap((away) => others.map((added) => [...week.filter((id) => !away.includes(id)), ...added]));
    return changed.some((each) => wishedIn(each, recipes) > wished && sumOf(each, recipes) <= most);
  }

  test.each(["budget", "cheapest"] as const)("%s", (priceLevel) => {
    let fewer = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const recipes = bank(seed);
      const lowest = sumOf(weekOf({ recipes, dinners: 5, priceLevel: "cheapest", seed, styles: noWishes }), recipes);
      const budget = lowest * 1.5;
      const week = weekOf({ recipes, dinners: 5, priceLevel, seed, ...(priceLevel === "budget" && { budget }) });
      if (canHaveMore(week, { recipes, most: priceLevel === "budget" ? budget * 0.9 : lowest * 1.1 })) fewer += 1;
    }
    expect(fewer).toBe(0);
  });
});
