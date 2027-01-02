import { describe, expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { budgetLeft } from "../shopping/budget-left";
import type { ListStore } from "../shopping/list-stores";
import { budgetTexts } from "./budget.texts";
import { laidOut } from "./lay-out";
import { choicesOf, replacementIn, suggestionFor } from "./suggestion-for";
import { budgetOf } from "./week-budget";
import type { WeekDish } from "./week-days";
import { itemsFor } from "./week-items";
import type { WeekPlan } from "./week-plan";
import { dearerItemsIn } from "./weekend";

const plan: WeekPlan = { adults: 2, children: [], dinners: 5, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "budget", budget: 110, dearerWeekend: true, useUp: [] };
/** 500 g of one ware for two, with the ware as its id. */
const using = (item: string, change: Partial<AnyRecipe> = {}): AnyRecipe => ({
  id: item,
  title: item,
  minutes: 45,
  servings: 2,
  url: null,
  householdId: "a", receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z",
  ingredients: [{ status: "clear", original: "", item, amount: 500, unit: "g" }],
  tags: ["vego"],
  hearts: [],
  ...change,
});
const dearWares = ["högrev", "laxfilé", "lövbiff", "räkor", "renskav"];
const recipes = [...dearWares, "pasta", "ris", "potatis", "gul lök", "smör"].map((ware) => using(ware));
const week = { firstDay: 1, recipeIds: [] as readonly string[], dishes: [] as readonly WeekDish[], recentWeeks: [], atHome: {}, stores: [] as readonly ListStore[], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false } };
const onDays = (days: Readonly<Record<string, number>>) => ({ recipeIds: Object.keys(days), dishes: Object.entries(days).map(([id, day]) => ({ id, day, isSuitable: false })) });
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
const dearIn = (ids: readonly (string | undefined)[]) => ids.filter((id) => id && dearWares.includes(id));

describe.each(["budget", "cheapest"] as const)("BR-5-D med %s och en dyrare rätt på helgen", (priceLevel) => {
  const weekWith = (change: Partial<WeekPlan>) => ({ ...week, plan: { ...plan, priceLevel, ...change } });
  const suggested = (change: Partial<typeof week>) => seeds.map((seed) => suggestionFor({ name: "2026-W53", week: { ...weekWith({}), ...change }, recipes, seed, swappedOut: [] }));

  test("styr priset alla rätter utom den, och den hamnar på helgen", () => {
    const weeks = suggested({});
    for (const { weekIds, dearerDish = "" } of weeks) {
      expect(weekIds).toHaveLength(5);
      expect(dearIn(weekIds.filter((id) => id !== dearerDish))).toEqual([]);
      const placed = laidOut(recipes.filter(({ id }) => weekIds.includes(id)), week, { dearerDish });
      expect(placed.find(({ id }) => id === dearerDish)?.day).toBe(5);
    }
    expect(dearIn(weeks.map(({ dearerDish }) => dearerDish)).length).toBeGreaterThan(1);
  });

  test.each([
    ["valet är av", weekWith({ dearerWeekend: false })],
    ["helgen inte planeras", weekWith({ dinners: 4 })],
    ["bara söndag är kvar", { ...weekWith({ dinners: 1 }), firstDay: 7 }],
    ["veckan redan har recept", onDays({ ris: 1 })],
  ] as const)("undantas ingen rätt när %s", (_when, change) => {
    for (const { dearerDish } of suggested(change)) expect(dearerDish).toBeUndefined();
  });

  test("får helgen en annan rätt än dem som har setts där", () => {
    const [first] = suggested({});
    const dearerDish = first?.dearerDish ?? "";
    const again = suggestionFor({ name: "2026-W53", week: weekWith({}), recipes, seed: 1, swappedOut: [], notOnWeekend: [dearerDish] });
    expect(again.dearerDish).toBeDefined();
    expect(again.dearerDish).not.toBe(dearerDish);
  });

  test("är startpaketet reserv för helgens rätt", () => {
    const withStarters = [...recipes.map((recipe) => ({ ...recipe, householdId: null })), using("fläskfilé")];
    const saturday = { ...weekWith({ dinners: 1 }), firstDay: 6 };
    for (const seed of seeds) expect(suggestionFor({ name: "2026-W53", week: saturday, recipes: withStarters, seed, swappedOut: [] }).weekIds).toEqual(["fläskfilé"]);
  });

  test("ser Byt på helgens rätt inte till priset, men det gör det för de andra", () => {
    const planned = { ...weekWith({}), ...onDays({ ris: 1, högrev: 6 }) };
    const swapped = (from: { readonly recipeId: string }, asked = planned) => dearIn(seeds.map((seed) => replacementIn({ ...from, week: asked, recipes, seed, swappedOut: [], suggestion: { recipeIds: [], storeId: undefined } })));
    expect(swapped({ recipeId: "högrev" }).length).toBeGreaterThan(0);
    expect(swapped({ recipeId: "ris" })).toEqual([]);
    expect(swapped({ recipeId: "högrev" }, { ...planned, ...weekWith({ dearerWeekend: false }), ...onDays({ ris: 1, högrev: 6 }) })).toEqual([]);
  });
});

test("BR-5-D Byt på en annan rätt räknar inte helgens rätt mot budgeten", () => {
  const wished = using("lövbiff", { tags: ["vego", "enkel"] });
  const planned = { ...week, plan: { ...plan, enkel: true, budget: 110 }, ...onDays({ ris: 1, högrev: 6 }) };
  const swapped = (asked: typeof planned) => replacementIn({ recipeId: "ris", week: asked, recipes: [...recipes.filter(({ id }) => id !== "lövbiff"), wished], seed: 1, swappedOut: [], suggestion: { recipeIds: [], storeId: undefined } });
  expect(swapped(planned)).toBe("lövbiff");
  expect(dearIn([swapped({ ...planned, plan: { ...planned.plan, dearerWeekend: false } })])).toEqual([]);
});

test("BR-5-D valet ger nya förslag, men inte när priset inte spelar någon roll", () => {
  const choicesWith = (change: Partial<WeekPlan>) => choicesOf({ ...week, plan: { ...plan, ...change } });
  expect(choicesWith({})).not.toBe(choicesWith({ dearerWeekend: false }));
  expect(choicesWith({ priceLevel: "any" })).toBe(choicesWith({ priceLevel: "any", dearerWeekend: false }));
});

describe("BR-5-D budgeten gäller resten av veckan", () => {
  // Butter is 60 kr for 500 g, and rice 28 kr for 1 kg.
  const bank = [using("smör"), using("ris"), using("mer smör", { ingredients: [{ status: "clear", original: "", item: "smör", amount: 100, unit: "g" }] })];
  const butterOnSaturday = onDays({ ris: 1, smör: 6 });
  const budgetWith = (change: Partial<typeof week>) => budgetOf({ week: { ...week, plan: { ...plan, budget: 20 }, ...change }, recipes: bank, swappedOut: [] });
  const plain = (text: string) => text.replaceAll(/\s/gu, " ");

  test("och bytena är inte för helgens rätt", () => {
    const { swaps, ...sums } = budgetWith(butterOnSaturday);
    expect(sums).toMatchObject({ kronor: 88, weekendKronor: 60, left: -8 });
    expect(swaps.map(({ from }) => from.id)).not.toContain("smör");
    expect(budgetWith({ ...butterOnSaturday, plan: { ...plan, budget: 20, dearerWeekend: false } })).toMatchObject({ kronor: 88, weekendKronor: 0, left: -68 });
  });

  test.each([
    ["på fredag när lördag är tom", onDays({ ris: 1, smör: 5 }), 60],
    ["inte på söndag", onDays({ ris: 1, smör: 7 }), 0],
    ["inte när den är borttagen", { ...butterOnSaturday, recipeIds: ["ris"] }, 0],
    ["inte när allt finns hemma", { ...butterOnSaturday, atHome: { smör: "500 g" } }, 0],
  ] as const)("utom rätten %s", (_which, change, kronor) => {
    expect(budgetWith(change).weekendKronor).toBe(kronor);
  });

  test("och de andra betalar bara vad de lägger till i ett delat paket", () => {
    // 600 g is two packages of 60 kr, and one of them is for the dish on Saturday.
    expect(budgetWith(onDays({ "mer smör": 1, smör: 6 }))).toMatchObject({ kronor: 120, weekendKronor: 60, left: -40 });
  });

  test("även för helgens matlådor", () => {
    // With two boxes 1 000 g of butter is two packages of 60 kr. The second one is for the boxes.
    expect(budgetWith({ ...onDays({ smör: 6 }), plan: { ...plan, budget: 20, lunchboxes: 2 } })).toMatchObject({ kronor: 120, weekendKronor: 60, left: -40 });
  });

  test("även på listan, och en lista från före valet är som förut", () => {
    const { dishes } = butterOnSaturday;
    const { items } = itemsFor({ recipes: bank, dishes, plan });
    const dearerItems = dearerItemsIn({ recipes: bank, plan, ...butterOnSaturday });
    const spent = { wholeWeek: items, store: { hasCard: false, prices: [] } };
    expect(budgetLeft({ budget: 20, dearerItems }, spent)).toEqual({ left: -8, weekendKronor: 60 });
    expect(budgetLeft({ budget: 20 }, spent)).toEqual({ left: -68, weekendKronor: 0 });
    expect(budgetLeft({}, spent)).toBeUndefined();
  });

  test("och texterna säger vad helgens rätt kostar", () => {
    const budget = budgetWith({ ...butterOnSaturday, plan: { ...plan, budget: 50 } });
    expect(plain(budgetTexts.within(budget, 50))).toBe("Veckan kostar ca 88 kr. Helgens rätt står för ca 60 kr. Resten ryms i budgeten på 50 kr, och det är ca 22 kr kvar.");
    expect(plain(budgetTexts.sum(budget, 20))).toBe("Med hela förpackningar landar veckan på ca 88 kr. Helgens rätt står för ca 60 kr. Budgeten på 20 kr gäller resten.");
    expect(plain(budgetTexts.left(budget))).toBe("Ca 22 kr kvar av budgeten. Helgens rätt på ca 60 kr är inte inräknad.");
    expect(plain(budgetTexts.left({ left: 22, weekendKronor: 0 }))).toBe("Ca 22 kr kvar av budgeten");
  });
});
