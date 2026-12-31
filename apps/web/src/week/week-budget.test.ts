import type { ProductPrice } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import type { ListStore } from "../shopping/list-stores";
import { listPrices } from "../shopping/store-choice";
import type { WeekPlan } from "./week-plan";
import { budgetOf } from "./week-budget";
import { itemsFor } from "./week-items";

const plan: WeekPlan = { adults: 2, children: [], dinners: 2, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "budget", budget: 100, dearerWeekend: false, useUp: [] };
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
const week = { recipeIds: ["lite smör", "mycket smör"], dishes: [], recentWeeks: [], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false }, atHome: {}, stores: [] as readonly ListStore[] };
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

test("BR-5-A ett byte räknas i samma butik, så att ett pris som saknas i en annan inte ser ut som en besparing", () => {
  const facts = { memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
  const storeWith = (storeId: string, prices: ListStore["prices"]): ListStore => ({ chain: "ica", storeId, name: storeId, hasCard: false, isForWeek: false, prices });
  const fruit = { ...facts, ware: "drakfrukt", amount: 1, unit: "st", price: 500 };
  // With rice instead of butter, the list is cheapest in the store that has no price for the fruit.
  const stores = [storeWith("a", [fruit]), storeWith("b", [{ ...facts, ware: "ris", amount: 1, unit: "kg", price: 1 }])];
  const { kronor, withoutPrice, swaps } = kronorOf({ recipeIds: ["mycket smör", "okänt"], stores });
  expect([kronor, withoutPrice]).toEqual([560, 0]);
  expect(swaps.map(({ from, to, kronor: less }) => [from.id, to.id, less])).toEqual([["okänt", "lite smör", 500], ["mycket smör", "ris", 32]]);
});

test("BR-5-A under budget visas inga byten", () => {
  expect(kronorOf({ plan: { ...plan, budget: 99_999 } }).swaps).toEqual([]);
});

test("BR-3-B ett byte räknar med matlådorna i den nya rätten, även när den inte är märkt", () => {
  const withBox = [recipe("mycket smör", [["smör", 300, "g"]], { tags: ["vego", "matlåda"] }), recipe("ris", [["ris", 2, "dl"]])];
  const swapsWith = (wanted: Pick<WeekPlan, "lunchboxes">) => budgetOf({ week: { ...week, recipeIds: ["mycket smör"], plan: { ...plan, budget: 20, ...wanted } }, recipes: withBox, swappedOut: [] }).swaps.map(({ to, kronor }) => [to.id, kronor]);
  // One package of 60 kr, and one bag of 28 kr.
  expect(swapsWith({ lunchboxes: 0 })).toEqual([["ris", 32]]);
  // 6 portions: 900 g butter is two packages, and 6 dl rice one bag.
  expect(swapsWith({ lunchboxes: 4 })).toEqual([["ris", 92]]);
});

test("BR-3-B ett byte räknar inte med det som var valt för rätten en tidigare gång i veckan", () => {
  const dishes = [{ id: "ris", isSuitable: false, chosen: 0 }];
  const boxes = { recipeIds: ["mycket smör"], dishes, plan: { ...plan, budget: 20, lunchboxes: 12 } };
  // 14 dl rice is two bags of 28 kr, and 2 100 g butter five packages of 60 kr.
  expect(budgetOf({ week: { ...week, ...boxes }, recipes: [recipe("mycket smör", [["smör", 300, "g"]]), recipe("ris", [["ris", 2, "dl"]])], swappedOut: [] }).swaps.map(({ kronor }) => kronor)).toEqual([244]);
});

/** Made up. Our own estimates are 60 kr for 500 g of butter and 28 kr for 1 kg of rice. */
const facts: ProductPrice = { amount: 500, unit: "g", price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
const storeWith = (name: string, butter: number, isForWeek = false): ListStore => ({ chain: "ica", storeId: name, name, hasCard: false, isForWeek, prices: [{ ...facts, ware: "smör", price: butter }] });

test("BR-5-A budgeten räknar i samma butik och med samma priser som listan", () => {
  const { items } = itemsFor({ recipes, dishes: week.recipeIds.map((id) => ({ id, isSuitable: false })), plan });
  for (const [stores, kronor] of [[[storeWith("dyr", 50), storeWith("billig", 30)], 30], [[storeWith("dyr", 50, true), storeWith("billig", 30)], 50], [[], 60]] as const) {
    expect(kronorOf({ stores })).toMatchObject({ kronor, left: 100 - kronor });
    expect(listPrices(items, { stores }).cost.toBuy).toBe(kronor);
  }
});

test("BR-5-A bytena sänker lika mycket som listans summa ändras, med butikens priser", () => {
  const over = { recipeIds: ["mycket smör"], plan: { ...plan, budget: 20 } };
  expect(kronorOf({ ...over, stores: [storeWith("dyr", 100)] }).swaps.map(({ to, kronor }) => [to.id, kronor])).toEqual([["ris", 72]]);
  // Butter on campaign is cheaper than rice, so there is nothing to change to.
  expect(kronorOf({ ...over, stores: [storeWith("billig", 25)] }).swaps).toEqual([]);
});

test("BR-5-A, BR-6-C budgeten och bytena räknar med ett pris som hushållet har rättat utan butik", () => {
  const withoutStore = { hasCard: false, prices: [], householdPrices: { smör: 45 } };
  const { kronor, left, swaps } = budgetOf({ week: { ...week, recipeIds: ["mycket smör"], plan: { ...plan, budget: 20 }, withoutStore }, recipes, swappedOut: [] });
  expect([kronor, left]).toEqual([45, -25]);
  expect(swaps.map(({ to, kronor: less }) => [to.id, less])).toEqual([["ris", 17]]);
});

test("SYN-6-E det som finns hemma dras av från summan, och utan mängd är priset detsamma", () => {
  const kronorWith = (...useUp: string[]) => kronorOf({ plan: { ...plan, useUp } }).kronor;
  expect(kronorWith("smör")).toBe(kronorWith());
  expect(kronorWith("400 g smör")).toBe(0);
  expect(kronorOf({ recipeIds: ["mycket smör", "ris"], plan: { ...plan, useUp: ["300 g smör"] } }).kronor).toBe(kronorOf({ recipeIds: ["ris"] }).kronor);
});
