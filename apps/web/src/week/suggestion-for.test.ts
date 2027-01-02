import type { ProductPrice } from "@veckokassen/domain";
import { describe, expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import type { ListStore } from "../shopping/list-stores";
import { choicesOf, limitsFor, replacementIn, suggestionFor } from "./suggestion-for";
import type { WeekPlan } from "./week-plan";
import { storeIn } from "./week-store";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 900, dearerWeekend: false, useUp: [] };
const recipes: AnyRecipe[] = Array.from({ length: 9 }, (_, index) => ({
  id: `vego ${index}`,
  title: `Vego ${index}`,
  minutes: 45,
  servings: 4,
  url: null,
  householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z",
  ingredients: [{ status: "clear", original: "2 dl ris", item: "ris", amount: 2, unit: "dl" }],
  tags: ["vego"],
  hearts: [],
}));
const week = { firstDay: 1, recipeIds: [] as readonly string[], dishes: [], recentWeeks: [] as readonly (readonly string[])[], atHome: {}, stores: [] as readonly ListStore[], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false } };
const suggested = (swappedOut: readonly string[]) => suggestionFor({ name: "2026-W53", week, recipes, seed: 1, swappedOut }).suggestion;

test("BR-2-C det bortbytta föreslås inte igen", () => {
  const { recipeIds, count } = suggested(["vego 3", "vego 5"]);
  expect(count).toBe(7);
  expect(recipeIds).not.toContain("vego 3");
  expect(recipeIds).not.toContain("vego 5");
});

test("BR-2-C det bortbytta kommer inte tillbaka ens när veckan inte går ihop utan det", () => {
  expect(suggested(["vego 3", "vego 5", "vego 7"])).toMatchObject({ count: 0, recipeIds: [] });
});

test("BR-5-B så billigt som möjligt visar det billigaste per portion först, och det som saknar pris sist", () => {
  const costing = (id: string, item: string, amount: number, servings = 4): AnyRecipe => ({ ...recipes[0]!, id, servings, ingredients: [{ status: "clear", original: "", item, amount, unit: "dl" }] });
  const bank = [costing("okänt", "drakfrukt", 1), costing("dyrt", "ris", 8), costing("billigt", "ris", 2), costing("stort", "ris", 6, 6), costing("mellan", "ris", 5)];
  const cheapest = { ...week, recipeIds: ["mellan"], plan: { ...plan, dinners: 2, priceLevel: "cheapest" as const } };
  expect(suggestionFor({ name: "2026-W53", week: cheapest, recipes: bank, seed: 1, swappedOut: [] }).suggestion.recipeIds).toEqual(["billigt", "stort", "mellan", "dyrt", "okänt"]);
});

test.each([
  ["any", {}, ["ris", "purjo"]],
  ["any", { householdId: null, addedAt: "2026-01-01T00:00:00Z" }, ["ris", "purjo"]],
  ["cheapest", {}, ["purjo"]],
  ["budget", {}, ["purjo"]],
] as const)("SYN-6-D rätten med varan kommer först bland förslagen i en vecka som har rätter (%s, %o)", (priceLevel, change, first) => {
  const own = ["ris", "a", "b", "c"].map((id): AnyRecipe => ({ ...recipes[0]!, id, householdId: "a" }));
  const leek: AnyRecipe = { ...own[0]!, id: "purjo", ingredients: [{ status: "clear", original: "", item: "purjolök", amount: 3, unit: "st" }], ...change };
  const chosen = { ...week, recipeIds: ["ris"], recentWeeks: [["purjo"]], plan: { ...plan, dinners: 2, priceLevel, useUp: ["purjo"] } };
  expect(suggestionFor({ name: "2026-W53", week: chosen, recipes: [...own, leek], seed: 1, swappedOut: [] }).suggestion.recipeIds.slice(0, first.length)).toEqual(first);
});

test("BR-5-B ett byte mellan budget och så billigt som möjligt ger nya förslag, och BR-5-C ett nytt belopp också", () => {
  const choicesWith = (change: Partial<WeekPlan>) => choicesOf({ ...week, plan: { ...plan, ...change } });
  expect(choicesWith({ priceLevel: "cheapest" })).not.toBe(choicesWith({ priceLevel: "budget" }));
  expect(choicesWith({ priceLevel: "budget", budget: 501 })).not.toBe(choicesWith({ priceLevel: "budget", budget: 500 }));
  expect(choicesWith({ priceLevel: "cheapest", budget: 501 })).toBe(choicesWith({ priceLevel: "cheapest", budget: 500 }));
  expect(choicesWith({ priceLevel: "budget" })).not.toBe(choicesWith({}));
});

test("BR-2-D alla recept som passar visas, även när veckan redan har recept som inte gör det", () => {
  const old = Array.from({ length: 7 }, (_, index) => `gammalt ${index}`);
  const { recipeIds } = suggestionFor({ name: "2026-W53", week: { ...week, recipeIds: old }, recipes, seed: 1, swappedOut: [] }).suggestion;
  expect(recipeIds).toHaveLength(16);
});

test("BR-2-D det bortbytta räknas inte bland dem som passar, varken nu eller om ni lättar på ett val", () => {
  const fish = { ...plan, fisk: 1 as const };
  const limitsWithout = (swappedOut: readonly string[]) => limitsFor({ week: { ...week, plan: fish }, recipes, swappedOut });
  expect(limitsWithout([])).toEqual({ count: 0, easing: { eased: [{ kind: "frequency", type: "fisk", from: 1, isAtLeast: false }], count: 9 } });
  expect(limitsWithout(["vego 3"]).easing?.count).toBe(8);
});

test("BR-11-A ett recept ur startpaketet är kvar i veckan, men inget annat ur det tränger undan hushållets egna", () => {
  const fish = ["fisk 1", "fisk 2"].map((id): AnyRecipe => ({ ...recipes[0]!, id, tags: ["fisk"] }));
  const own = Array.from({ length: 11 }, (_, index): AnyRecipe => ({ ...recipes[0]!, id: `eget ${index}`, householdId: "a" }));
  const chosen = { ...week, recipeIds: ["fisk 1"], plan: { ...plan, fisk: 1 as const } };
  for (let seed = 0; seed < 10; seed += 1) {
    const { recipeIds } = suggestionFor({ name: "2026-W53", week: chosen, recipes: [...fish, ...own], seed, swappedOut: [] }).suggestion;
    expect(recipeIds[0]).toBe("fisk 1");
    expect(recipeIds.slice(1).toSorted()).toEqual(own.map(({ id }) => id).toSorted());
  }
});

test("BR-5-B, BR-11-A med så billigt som möjligt tävlar startpaketet på lika villkor, men annars är det reserv", () => {
  const costing = (id: string, item: string, householdId: string | null): AnyRecipe => ({ ...recipes[0]!, id, householdId, ingredients: [{ status: "clear", original: "", item, amount: 500, unit: "g" }] });
  const both = [costing("dyrt från nätet", "laxfilé", "a"), costing("billigt i startpaketet", "pasta", null)];
  const weekFor = (priceLevel: WeekPlan["priceLevel"]) => suggestionFor({ name: "2026-W53", week: { ...week, plan: { ...plan, dinners: 1, priceLevel } }, recipes: both, seed: 1, swappedOut: [] }).weekIds;
  expect(weekFor("cheapest")).toEqual(["billigt i startpaketet"]);
  expect(weekFor("budget")).toEqual(["dyrt från nätet"]);
  expect(weekFor("any")).toEqual(["dyrt från nätet"]);
});

/** Made up, for 100 g. */
const facts: ProductPrice = { amount: 100, unit: "g", price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
const storeWith = (name: string, prices: Readonly<Record<string, number>>, isForWeek = false): ListStore =>
  ({ chain: "ica", storeId: name, name, hasCard: false, isForWeek, prices: Object.entries(prices).map(([ware, price]) => ({ ...facts, ware, price })) });
const dish = (item: string): AnyRecipe => ({ ...recipes[0]!, id: item, servings: 2, ingredients: [{ status: "clear", original: "", item, amount: 100, unit: "g" }] });
const bank = ["laxfilé", "nötfärs", "räkor"].map(dish);
const [fishShop, meatShop] = [storeWith("fisk", { laxfilé: 10, nötfärs: 90, räkor: 50 }), storeWith("kött", { laxfilé: 90, nötfärs: 20, räkor: 50 })];

describe.each(["budget", "cheapest"] as const)("BR-5-C med %s", (priceLevel) => {
  // So tight that only the cheapest fits.
  const priced = { ...week, plan: { ...plan, dinners: 1, priceLevel, budget: 10 } };
  const askedFor = (change: Partial<typeof priced>) => ({ name: "2026-W53", week: { ...priced, ...change }, recipes: bank, seed: 1, swappedOut: [] });
  const idsFor = (change: Partial<typeof priced>) => suggestionFor(askedFor(change)).suggestion.recipeIds;

  test("planeras en tom vecka i den butik där listan blir billigast, i vilken ordning butikerna än kommer", () => {
    for (const stores of [[fishShop, meatShop], [meatShop, fishShop]]) {
      expect(idsFor({ stores })).toEqual(["laxfilé", "räkor", "nötfärs"]);
      expect(storeIn({ ...priced, stores, recipeIds: ["laxfilé"] }, { recipes: bank })?.name).toBe("fisk");
    }
  });

  test("planeras en tom vecka även efter en butik där hushållet bara har rättat priser", () => {
    const stores = [meatShop, { ...storeWith("rättad", {}), correctedPrices: { laxfilé: 1 } }];
    expect(idsFor({ stores })[0]).toBe("laxfilé");
  });

  test("visas en tom vecka med priserna från den butik som den planerades för, även när de billigaste förslagen kostar mindre i en annan", () => {
    const fish = ["laxfilé", "räkor"].map((ware): AnyRecipe => ({ ...dish(ware), tags: ["fisk"] }));
    const recipesWithFish = [...fish, ...["nötfärs", "fläskfilé"].map((ware): AnyRecipe => ({ ...dish(ware), tags: ["nöt"] }))];
    const stores = [storeWith("båda", { laxfilé: 40, räkor: 45, nötfärs: 10, fläskfilé: 30 }), storeWith("bara kött", { laxfilé: 90, räkor: 90, nötfärs: 20, fläskfilé: 10 })];
    const empty = { ...priced, stores, plan: { ...priced.plan, dinners: 2, fisk: 1 as const } };
    const { suggestion } = suggestionFor({ ...askedFor({}), week: empty, recipes: recipesWithFish });
    expect(suggestion.recipeIds.slice(0, 2)).toEqual(["nötfärs", "fläskfilé"]);
    expect(storeIn(empty, { recipes: recipesWithFish, suggestion })?.name).toBe("båda");
  });

  test("BR-6-C planeras och byts med det pris som hushållet har rättat utan butik", () => {
    const withoutStore = { hasCard: false, prices: [], householdPrices: { räkor: 1 } };
    const asked = { ...askedFor({}), week: { ...priced, withoutStore } };
    expect(idsFor({})[0]).not.toBe("räkor");
    expect(suggestionFor(asked).suggestion.recipeIds[0]).toBe("räkor");
    expect(replacementIn({ ...asked, recipeId: "laxfilé", suggestion: { recipeIds: [], storeId: undefined } })).toBe("räkor");
  });

  test("väljs butiken utan hänsyn till önskemålen, eftersom de kommer efter priset", () => {
    const wished = { ...dish("räkor"), tags: ["vego", "enkel"] } as const;
    const stores = [storeWith("billig", { laxfilé: 10, räkor: 90 }), storeWith("dyr", { laxfilé: 60, räkor: 50 })];
    const { suggestion, weekIds } = suggestionFor({ ...askedFor({ stores, plan: { ...priced.plan, enkel: true } }), recipes: [dish("laxfilé"), wished] });
    expect([suggestion.storeId, weekIds]).toEqual(["billig", ["laxfilé"]]);
  });

  test("gäller den butik som är vald för veckan, även när en annan är billigare", () => {
    expect(idsFor({ stores: [fishShop, { ...meatShop, isForWeek: true }] })).toEqual(["nötfärs", "räkor", "laxfilé"]);
  });

  test("gäller listans butik när veckan redan har recept, och Byt följer den", () => {
    const stores = [fishShop, meatShop];
    expect(idsFor({ stores, recipeIds: ["nötfärs"] })).toEqual(["nötfärs", "räkor", "laxfilé"]);
    expect(replacementIn({ ...askedFor({ stores, recipeIds: ["nötfärs"] }), recipeId: "nötfärs", suggestion: { recipeIds: [], storeId: undefined } })).toBe("räkor");
    expect(replacementIn({ ...askedFor({ stores, recipeIds: ["laxfilé"] }), recipeId: "räkor", suggestion: { recipeIds: [], storeId: undefined } })).toBe("nötfärs");
  });

  test("ger en annan vald butik nya förslag", () => {
    const choices = (stores: readonly ListStore[]) => choicesOf({ ...priced, stores });
    expect(choices([fishShop, { ...meatShop, isForWeek: true }])).not.toBe(choices([fishShop, meatShop]));
  });
});

test("BR-5-C med spelar ingen roll påverkar butikernas priser inte förslagen", () => {
  const idsWith = (stores: readonly ListStore[]) => suggestionFor({ name: "2026-W53", week: { ...week, stores, plan: { ...plan, dinners: 1 } }, recipes: bank, seed: 1, swappedOut: [] }).suggestion.recipeIds;
  expect(idsWith([fishShop])).toEqual(idsWith([]));
  expect(idsWith([{ ...meatShop, isForWeek: true }])).toEqual(idsWith([]));
  expect(choicesOf({ ...week, stores: [{ ...meatShop, isForWeek: true }] })).toBe(choicesOf(week));
});

test("BR-5-C har veckan recept redan tränger det som ni åt nyligen ändå inte undan reserven", () => {
  const own = { ...recipes[0]!, householdId: "a" };
  const ate = recipes.slice(0, 6).map(({ id }): AnyRecipe => ({ ...own, id: `åt nyligen ${id}` }));
  const chosen = ["vald 1", "vald 2"].map((id): AnyRecipe => ({ ...own, id, tags: ["fisk"] }));
  const others = recipes.slice(0, 5).map(({ id }): AnyRecipe => ({ ...own, id: `eget ${id}` }));
  const reserve = recipes.slice(0, 3).map(({ id }): AnyRecipe => ({ ...own, id: `reserv ${id}`, householdId: null }));
  const asked = { ...week, recipeIds: chosen.map(({ id }) => id), recentWeeks: [chosen.map(({ id }) => id), ate.map(({ id }) => id)], plan: { ...plan, dinners: 5, fisk: 0 as const, priceLevel: "budget" as const } };
  const { recipeIds } = suggestionFor({ name: "2026-W53", week: asked, recipes: [...ate, ...chosen, ...others, ...reserve], seed: 1, swappedOut: [] }).suggestion;
  expect(recipeIds.filter((id) => id.startsWith("reserv"))).toHaveLength(3);
});

test("BR-2-G, BR-5-C de fyra senaste veckornas recept kommer sist, det senaste allra sist, vad priset än betyder och även med hjärta", () => {
  const recentWeeks = [["laxfilé"], [], [], ["nötfärs", "laxfilé"], ["räkor"]];
  const stores = [storeWith("fisk", { laxfilé: 10, nötfärs: 20, räkor: 50 })];
  const idsWith = (change: Partial<WeekPlan>, seed: number) => suggestionFor({ name: "2026-W53", week: { ...week, recentWeeks, stores, plan: { ...plan, dinners: 1, ...change } }, recipes: bank.map((recipe) => (recipe.id === "räkor" ? recipe : { ...recipe, hearts: [{}] })), seed, swappedOut: [] }).suggestion.recipeIds;
  for (const priceLevel of ["budget", "cheapest", "any"] as const)
    for (let seed = 0; seed < 20; seed += 1) expect(idsWith({ priceLevel }, seed)).toEqual(["räkor", "nötfärs", "laxfilé"]);
});

test("BR-3-B ett byte räknar med de matlådor som någon har valt i veckan", () => {
  const wares = { a: "crème fraiche", b: "gräddfil", c: "ris", "mer crème": "crème fraiche", "mer gräddfil": "gräddfil" };
  const bank = Object.entries(wares).map(([id, item]): AnyRecipe => ({ ...recipes[0]!, id, servings: 2, ingredients: [{ status: "clear", original: "", item, amount: 1, unit: "dl" }] }));
  // The one with two lunch boxes uses its whole package, so only the other one has a rest.
  const swappedWith = (boxesIn: Record<"a" | "b", number>) => {
    const dishes = Object.entries(boxesIn).map(([id, chosen]) => ({ id, chosen, isSuitable: false }));
    const boxes = { ...week, recipeIds: ["a", "b", "c"], dishes, plan: { ...plan, lunchboxes: 2 } };
    return replacementIn({ week: boxes, recipes: bank, seed: 1, swappedOut: [], recipeId: "c", suggestion: { recipeIds: [], storeId: undefined } });
  };
  expect([swappedWith({ a: 2, b: 0 }), swappedWith({ a: 0, b: 2 })]).toEqual(["mer gräddfil", "mer crème"]);
});

test("SYN-6-G butiken väljs så att veckan inte blir mer än 50 kr dyrare för att något ska ätas upp", () => {
  const foods = ["laxfilé", "räkor", "nötfärs", "purjolök"];
  const stores = [storeWith("dyr bas", { laxfilé: 70, räkor: 70, nötfärs: 70, purjolök: 10 }), storeWith("billig bas", { laxfilé: 20, räkor: 20, nötfärs: 20, purjolök: 250 })];
  const empty = { ...week, stores, plan: { ...plan, dinners: 3, priceLevel: "cheapest" as const, useUp: ["purjo"] } };
  const { suggestion, weekIds } = suggestionFor({ name: "2026-W53", week: empty, recipes: foods.map(dish), seed: 1, swappedOut: [] });
  expect([suggestion.storeId, weekIds.toSorted()]).toEqual(["billig bas", ["laxfilé", "nötfärs", "räkor"]]);
  // It is the first of the suggestions, also before the week has been saved.
  expect(suggestion.recipeIds[0]).toBe("purjolök");
});
