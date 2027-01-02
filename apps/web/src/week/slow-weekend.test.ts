import { describe, expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { laidOut } from "./lay-out";
import { plansWeekend } from "./plan-left";
import { replacementIn, suggestionFor } from "./suggestion-for";
import { withSlowShown } from "./slow-weekend";
import type { WeekDish } from "./week-days";
import type { WeekPlan } from "./week-plan";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: true, enkel: false, långkok: true, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 800, dearerWeekend: false, useUp: [] };
const recipe = (id: AnyRecipe["id"], change: Partial<AnyRecipe> = {}): AnyRecipe => ({
  id, title: id, minutes: 20, servings: 2, url: null, householdId: "a", receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z",
  ingredients: [{ status: "clear", original: "", item: "pasta", amount: 500, unit: "g" }],
  tags: ["vego"],
  hearts: [],
  ...change,
});
const slow = { minutes: 180, tags: ["vego", "långkok"] } as const;
const recipes = [...Array.from({ length: 14 }, (_, index) => recipe(`snabb ${index + 1}`)), recipe("långkok 1", slow), recipe("långkok 2", slow), recipe("långkok 3", slow)];
const isSlow = (id = "") => id.startsWith("långkok");
const week = { firstDay: 1, recipeIds: [] as readonly string[], dishes: [] as readonly WeekDish[], recentWeeks: [], atHome: {}, stores: [], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false } };
const weekOn = (days: Readonly<Record<string, number>>) => ({ ...week, recipeIds: Object.keys(days), dishes: Object.entries(days).map(([id, day]) => ({ id, day, isSuitable: false })) });
const suggested = (asked: typeof week, seed = 1) => suggestionFor({ name: "2026-W53", week: asked, recipes, seed, swappedOut: [] });
const placed = (asked: typeof week, seed: number) => laidOut(recipes.filter(({ id }) => suggested(asked, seed).weekIds.includes(id)), asked, { plan: asked.plan });
const seeds = [1, 2, 3, 4, 5, 6];

describe("BR-1-C, BR-15-C snabbt och långkok ihop", () => {
  test("ger en tom vecka ett långkok på lördag, och ett till bland förslagen", () => {
    for (const seed of seeds) {
      expect(placed(week, seed).filter(({ id }) => isSlow(id)).map(({ day }) => day)).toEqual([6]);
      expect(suggested(week, seed).suggestion.recipeIds.filter(isSlow).length).toBeGreaterThanOrEqual(2);
    }
  });

  test("ger söndagen långkoket när bara den är kvar, och veckan inget när helgen inte planeras", () => {
    expect(placed({ ...week, firstDay: 7, plan: { ...plan, dinners: 1 } }, 1)).toEqual([{ id: expect.stringMatching(/^långkok/u), day: 7 }]);
    for (const seed of seeds) expect(suggested({ ...week, plan: { ...plan, dinners: 5 } }, seed).weekIds.filter(isSlow)).toEqual([]);
  });

  test.each(["any", "budget", "cheapest"] as const)("visar ett långkok bland förslagen när veckan redan har recept, med priset %s", (priceLevel) => {
    for (const seed of seeds) {
      const { suggestion } = suggested({ ...weekOn({ "snabb 1": 1, "snabb 2": 2, "snabb 3": 3 }), plan: { ...plan, priceLevel } }, seed);
      expect(suggestion.recipeIds.some(isSlow)).toBe(true);
      expect(suggestion.recipeIds).toEqual(expect.arrayContaining(["snabb 1", "snabb 2", "snabb 3"]));
    }
  });

  test("byter helgens långkok mot ett annat, och andra rätter mot något annat", () => {
    const planned = weekOn({ "snabb 1": 1, "långkok 2": 3, "långkok 1": 6 });
    const swapped = (recipeId: AnyRecipe["id"], recipeIds: readonly string[] = []) => seeds.map((seed) => isSlow(replacementIn({ recipeId, week: planned, recipes, seed, swappedOut: [], suggestion: { recipeIds, storeId: undefined } })));
    expect(new Set(swapped("långkok 1"))).toEqual(new Set([true]));
    expect(new Set([...swapped("snabb 1"), ...swapped("långkok 2")])).toEqual(new Set([false]));
    expect(replacementIn({ recipeId: "långkok 3", week: weekOn({ "snabb 1": 1 }), recipes, seed: 1, swappedOut: [], suggestion: { recipeIds: ["långkok 3"], storeId: undefined } })).toMatch(/^långkok/u);
  });

  test("räknar fredagen som vardag vid Byt", () => {
    for (const seed of seeds) expect(replacementIn({ recipeId: "långkok 1", week: weekOn({ "långkok 1": 5 }), recipes, seed, swappedOut: [], suggestion: { recipeIds: [], storeId: undefined } })).toMatch(/^snabb/u);
  });

  test("är den dyrare rätten på helgen lördagens långkok, och den ligger i veckan", () => {
    const fish = [recipe("fisk 1", { tags: ["fisk"], hearts: [{}] }), recipe("fisk 2", { tags: ["fisk"], hearts: [{}] })];
    for (const seed of seeds) {
      const asked = { ...week, firstDay: 6, plan: { ...plan, dinners: 2, fisk: 1 as const, priceLevel: "cheapest" as const, dearerWeekend: true } };
      const { weekIds, dearerDish } = suggestionFor({ name: "2026-W53", week: asked, recipes: [...recipes, ...fish], seed, swappedOut: [] });
      expect(isSlow(dearerDish)).toBe(true);
      expect(weekIds).toContain(dearerDish);
      const days = laidOut([...recipes, ...fish].filter(({ id }) => weekIds.includes(id)), asked, { dearerDish, plan: asked.plan });
      expect(days.find(({ id }) => id === dearerDish)?.day).toBe(6);
    }
  });

  test("lägger långkoket på lördag före fisk och det som ska ätas upp", () => {
    const shown = [recipe("fisk", { tags: ["fisk"] }), recipe("långkok 1", slow)];
    expect(laidOut(shown, { ...week, firstDay: 6 }, { plan }).map(({ day }) => day)).toEqual([7, 6]);
    expect(laidOut(shown, { ...week, firstDay: 6 }, { plan: { ...plan, snabb: false } }).map(({ day }) => day)).toEqual([6, 7]);
  });

  test("visar ett långkok även när helgen är full, utan fler förslag än annars", () => {
    const planned = { ...weekOn({ "snabb 1": 6, "snabb 2": 7, "snabb 3": 1 }), plan: { ...plan, dinners: 5 } };
    for (const seed of seeds) {
      const ids = suggested(planned, seed).suggestion.recipeIds;
      expect(ids.some(isSlow)).toBe(true);
      expect(ids).toHaveLength(suggested({ ...planned, plan: { ...planned.plan, långkok: false } }, seed).suggestion.recipeIds.length);
    }
    // One in the week is not one to choose.
    for (const seed of seeds) expect(suggested(weekOn({ "långkok 1": 6, "snabb 3": 1 }), seed).suggestion.recipeIds.filter(isSlow).length).toBeGreaterThan(1);
  });

  test("byter ut det sista förslaget mot ett långkok, om inget av de nya är det", () => {
    const shown = (ids: readonly string[], recipeIds: readonly string[]) => withSlowShown(ids, 3, { plan, recipes, recipeIds });
    expect(shown(["snabb 1", "snabb 2", "snabb 3", "långkok 1"], [])).toEqual(["snabb 1", "snabb 2", "långkok 1"]);
    expect(shown(["långkok 2", "snabb 2", "snabb 3", "långkok 1"], ["långkok 2"])).toEqual(["långkok 2", "snabb 2", "långkok 1"]);
    expect(shown(["snabb 1", "långkok 1", "snabb 3", "långkok 2"], [])).toEqual(["snabb 1", "långkok 1", "snabb 3"]);
  });

  test("gäller bara ett av dem hela veckan, som förut", () => {
    const onlySlow = { ...week, plan: { ...plan, snabb: false } };
    expect(suggested(onlySlow).weekIds.filter(isSlow)).toHaveLength(3);
  });

  test("vet om helgen planeras, också när veckan har börjat", () => {
    const passed = [{ day: 1 }, { day: 2 }];
    expect([plansWeekend(6, { firstDay: 1, dishes: [] }), plansWeekend(5, { firstDay: 1, dishes: [] })]).toEqual([true, false]);
    expect([plansWeekend(5, { firstDay: 3, dishes: passed }), plansWeekend(6, { firstDay: 3, dishes: passed }), plansWeekend(1, { firstDay: 7, dishes: [] })]).toEqual([false, true, true]);
    // Somebody has moved one there.
    expect(plansWeekend(5, { firstDay: 1, dishes: [{ day: 6 }] })).toBe(true);
    // Every dinner has passed.
    expect(plansWeekend(2, { firstDay: 7, dishes: passed })).toBe(false);
  });
});
