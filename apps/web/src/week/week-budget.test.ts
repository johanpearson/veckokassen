import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import type { WeekPlan } from "./week-plan";
import { budgetOf } from "./week-budget";

const plan: WeekPlan = { adults: 2, children: [], dinners: 2, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, priceLevel: "budget", budget: 100 };
const recipe = (id: string, rows: [item: string, amount: number, unit: "g" | "dl" | "st"][], change: Partial<AnyRecipe> = {}): AnyRecipe => ({
  id,
  title: id,
  minutes: 45,
  servings: 2,
  url: null,
  householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z",
  ingredients: rows.map(([item, amount, unit]) => ({ status: "clear", original: item, item, amount, unit })),
  tags: ["vego"],
  hearts: [],
  ...change,
});
const recipes = [recipe("lite smör", [["smör", 100, "g"]]), recipe("mycket smör", [["smör", 300, "g"]]), recipe("ris", [["ris", 2, "dl"]]), recipe("okänt", [["drakfrukt", 1, "st"]])];
const week = { recipeIds: ["lite smör", "mycket smör"], dishes: [], lastWeekIds: [], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false }, atHome: {} };
const kronorOf = (change: Partial<typeof week>, swappedOut: readonly string[] = []) => budgetOf({ week: { ...week, ...change }, recipes, swappedOut });

test("BR-5-A summan är listans, så ett paket som två rätter delar räknas en gång", () => {
  const { kronor } = kronorOf({ recipeIds: ["lite smör"] });
  expect(kronor).toBeGreaterThan(0);
  expect(kronorOf({}).kronor).toBe(kronor);
});

test("BR-5-A det som står under Har hemma räknas inte in, om mängden är densamma", () => {
  expect(kronorOf({ atHome: { smör: "500 g" } }).kronor).toBe(0);
  expect(kronorOf({ atHome: { smör: "1 kg" } }).kronor).toBe(kronorOf({}).kronor);
});

test("BR-5-A över budget visas hur mycket och byten som sänker summan, men inte till det som saknar pris eller är bortbytt", () => {
  const over = { recipeIds: ["mycket smör"], plan: { ...plan, budget: 20 } };
  const { kronor, left, swaps } = kronorOf(over);
  expect(left).toBe(-40);
  expect(swaps.map(({ from, to }) => [from.id, to.id])).toEqual([["mycket smör", "ris"]]);
  expect(swaps[0]?.kronor).toBe(kronor - kronorOf({ recipeIds: ["ris"] }).kronor);
  expect(kronorOf(over, ["ris"]).swaps).toEqual([]);
  // Chosen again after a swap.
  expect(kronorOf(over, ["mycket smör"]).swaps).toEqual(swaps);
});

test("BR-5-A under budget visas inga byten", () => {
  expect(kronorOf({ plan: { ...plan, budget: 99_999 } }).swaps).toEqual([]);
});

test("BR-5-A ett byte som lämnar matlådorna utan rätt är inte billigare, för då saknas de i summan", () => {
  const withBox = [recipe("mycket smör", [["smör", 300, "g"]], { tags: ["vego", "matlåda"] }), recipe("ris", [["ris", 2, "dl"]])];
  const boxes = { ...week, recipeIds: ["mycket smör"], plan: { ...plan, budget: 20, lunchboxes: 2 } };
  expect(budgetOf({ week: boxes, recipes: withBox, swappedOut: [] }).swaps).toEqual([]);
});
