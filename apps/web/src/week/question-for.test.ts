import type { RecipeTag } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { moreFor, questionFor } from "./question-for";
import type { WeekPlan } from "./week-plan";

const now = Date.parse("2026-12-26T12:00:00Z");
const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 900, dearerWeekend: false, useUp: [] };
const fetched = (id: string, change: Partial<AnyRecipe> = {}): AnyRecipe => ({
  id, title: id, minutes: 45, servings: 4, url: "https://www.exempel.se", householdId: "a", receptapiSlug: id, statedAllergies: [], addedAt: "2026-12-25T12:00:00Z",
  ingredients: [{ status: "clear", original: "2 dl ris", item: "ris", amount: 2, unit: "dl" }], tags: ["vego"] satisfies RecipeTag[], hearts: [], ...change,
});
const asked = (recipes: readonly AnyRecipe[], change: Partial<WeekPlan> = {}, recentWeeks: readonly (readonly string[])[] = []) =>
  questionFor({ week: { name: "2026-W53", plan: { ...plan, ...change }, recipeIds: [], dishes: [], recentWeeks, exclusions: { allergies: ["mjölk"], dislikes: [], isChangeLost: false } }, recipes, swappedOut: [], now });
const typesOf = (...given: Parameters<typeof asked>) => asked(...given)?.types;
const some = (count: number, change: Partial<AnyRecipe> = {}) => Array.from({ length: count }, (_, index) => fetched(`${change.addedAt ?? ""} ${String(change.tags)} ${index}`, change));
const old = { addedAt: "2026-12-10T12:00:00Z" };

test("BR-11-A högst tre mattyper söks, och bara sådana som får vara med", () => {
  expect(typesOf([], { fisk: 0, vego: 0 })?.toSorted()).toEqual(["fläsk", "kyckling", "nöt"]);
  expect(typesOf([])).toHaveLength(3);
});

test("BR-11-A mattyperna turas om från vecka till vecka", () => {
  const typesIn = (name: string) => questionFor({ week: { name, plan, recipeIds: [], dishes: [], recentWeeks: [], exclusions: { allergies: [], dislikes: [], isChangeLost: false } }, recipes: [], swappedOut: [], now })?.types ?? [];
  expect(new Set(["2026-W50", "2026-W51", "2026-W52"].flatMap(typesIn)).size).toBe(5);
});

test("BR-11-A är veckans alla middagar bestämda söks bara de mattyperna", () => {
  expect(typesOf([], { dinners: 4, fisk: 2, vego: 2 })?.toSorted()).toEqual(["fisk", "vego"]);
  expect(typesOf([], { dinners: 5, fisk: 2, vego: 2 })).toHaveLength(3);
});

test("BR-11-A så många som fattas till veckan och bytena hämtas, och inget när de räcker", () => {
  expect(asked([])?.count).toBe(12);
  expect(asked(some(5))?.count).toBe(7);
  expect(asked(some(12))).toBeUndefined();
});

test("BR-11-A räcker recepten men för få av dem är nya hämtas de som fattas till sex", () => {
  expect(asked([...some(20, old), ...some(1)])?.count).toBe(5);
  expect(asked([...some(20, old), ...some(6)])).toBeUndefined();
});

test("BR-11-E den som ber om fler får en hel omgång av mattyper som får vara med, och slumpen väljer vilka", () => {
  const chances = [0, 0.2, 0.4, 0.6, 0.8, 0.99];
  const all = chances.map((chance) => moreFor({ ...plan, fisk: 0 }, chance));
  expect(new Set(all.flatMap((question) => question?.types)).size).toBe(4);
  for (const question of all) expect([question?.types.length, question?.types.includes("fisk"), question?.count]).toEqual([3, false, 12]);
  expect(moreFor({ ...plan, dinners: 3, vego: 3 }, 0.5)?.types).toEqual(["vego"]);
  expect(moreFor({ ...plan, fisk: 0, vego: 0, kyckling: 0, nöt: 0, fläsk: 0 }, 0.5)).toBeUndefined();
});

/** The function takes one of each type in turn, so every type gets its share of the count. */
test("BR-11-A fattas en mattyp som ni har valt hämtas så många av den att veckan går ihop", () => {
  const recipes = [...some(12), ...some(1, { tags: ["fläsk"] })];
  expect(asked(recipes, { fläsk: 1 })).toBeUndefined();
  expect(asked(recipes, { nöt: 2, fläsk: 1 })).toEqual({ types: ["nöt"], count: 2 });
  const both = asked(recipes, { nöt: 2, fisk: 2 });
  expect([both?.types.toSorted(), both?.count]).toEqual([["fisk", "nöt"], 4]);
  expect(asked(some(9), { nöt: 2 })).toEqual({ types: ["nöt"], count: 3 });
  expect(asked([], { nöt: 2 })).toMatchObject({ types: ["nöt", expect.anything(), expect.anything()], count: 12 });
});

test("BR-1-D, BR-11-A en mattyp som är minst ett antal fyller också de fria middagarna, och söks när de fattas", () => {
  const chicken = { tags: ["kyckling"] } satisfies Partial<AnyRecipe>;
  expect(asked(some(12, chicken), { kyckling: 1, atLeast: ["kyckling"] })).toBeUndefined();
  expect(asked(some(12, chicken), { kyckling: 1 })?.count).toBe(6);
  expect(asked(some(12), { kyckling: 2, atLeast: ["kyckling"] })).toEqual({ types: ["kyckling"], count: 2 });
  expect(asked(some(4), { fisk: 0, vego: 0, nöt: 0, fläsk: 0, kyckling: 1, atLeast: ["kyckling"] })).toEqual({ types: ["kyckling"], count: 12 });
  // One chicken because it was chosen, and five since nothing else can fill the week. Each type gets half of the count.
  const onlyChicken = asked(some(12), { vego: 1, fisk: 0, nöt: 0, fläsk: 0, kyckling: 1, atLeast: ["kyckling"] });
  expect(Number(onlyChicken?.count) / Number(onlyChicken?.types.length)).toBeGreaterThanOrEqual(6);
});

test("BR-11-A recept som inte får plats i en vecka som följer valen räknas inte till dem som räcker", () => {
  const fish = some(12, { tags: ["fisk"] });
  const free = asked(fish, { fisk: 2 });
  expect(free?.types).not.toContain("fisk");
  expect(free?.count).toBeGreaterThanOrEqual(5);
  const beef = some(12, { tags: ["nöt"] });
  expect(asked(beef, { fisk: 3, vego: 2, kyckling: 2 })?.count).toBe(12);
  const exact = [...some(2, { tags: ["fisk"] }), ...some(2), ...some(3, { tags: ["kyckling"] })];
  expect(asked([...exact, ...beef], { fisk: 2, vego: 2, kyckling: 3 })?.count).toBe(5);
});

test.each<[string, Partial<AnyRecipe>, boolean]>([
  ["kommer från startpaketet", { householdId: null, receptapiSlug: null }, false],
  ["kommer från startpaketet och har ett hjärta", { householdId: null, receptapiSlug: null, hearts: [{}] }, true],
  ["kommer från en länk", { receptapiSlug: null }, true],
  ["är äldre än en vecka", old, true],
  ["har en osäker rad", { ingredients: [{ status: "unsure", original: "obegripligt 5 x" }] }, false],
  ["innehåller något uteslutet", { statedAllergies: ["mjölk"] }, false],
])("BR-11-A ett recept som %s räknas till dem som räcker: %j", (_, change, isCounted) => {
  expect(asked([...some(11), fetched("c", change)])?.count).toBe(isCounted ? undefined : 1);
});

test("BR-11-A de fyra senaste veckornas recept räknas inte till dem som räcker", () => {
  // Eaten one, two, four and five weeks ago.
  const eaten = [1, 2, 4, 5].map((weeksAgo) => [...Array<readonly string[]>(weeksAgo - 1).fill([]), ["c"]]);
  const countsWith = (change: Partial<WeekPlan>) => eaten.map((recentWeeks) => asked([...some(11), fetched("c")], change, recentWeeks)?.count);
  for (const priceLevel of ["budget", "cheapest", "any"] as const) expect(countsWith({ priceLevel })).toEqual([1, 1, 1, undefined]);
});

test("BR-11-A har ni valt bort alla mattyper finns inget att hämta", () => {
  expect(asked([], { fisk: 0, vego: 0, kyckling: 0, nöt: 0, fläsk: 0 })).toBeUndefined();
});

test("SYN-6-F har hushållet färre än två rätter till en vara söks den, även när recepten räcker", () => {
  const leek = { ingredients: [{ status: "clear", original: "1 st purjolök", item: "purjolök", amount: 1, unit: "st" }] } satisfies Partial<AnyRecipe>;
  const [first, second] = [fetched("a", leek), fetched("b", leek)];
  const useUp = ["2 st purjo"];
  expect(asked([...some(12), first], { useUp })).toEqual({ types: [], count: 12, wares: ["purjo"], wareTypes: ["fisk", "vego", "kyckling", "nöt", "fläsk"] });
  expect(asked([...some(12), first, second], { useUp })).toBeUndefined();
  // The starter pack is only a reserve.
  expect(asked([...some(12), first, { ...second, householdId: null, receptapiSlug: null }], { useUp })?.wares).toEqual(["purjo"]);
  // They have no room when all the dinners are of other kinds.
  const chosen = [...some(9, { tags: ["fisk"] }), ...some(9, { tags: ["kyckling"] }), first, second];
  expect(asked(chosen, { useUp, dinners: 5, fisk: 3, kyckling: 2 })).toMatchObject({ wares: ["purjo"], wareTypes: ["fisk", "kyckling"] });
  expect(asked([], { useUp })).toMatchObject({ types: [expect.anything(), expect.anything(), expect.anything()], count: 12, wares: ["purjo"] });
});

test("SYN-6-F högst två varor söks, och bara sådana som appen känner igen och hushållet inte utesluter", () => {
  expect(asked(some(12), { useUp: ["purjo", "dill", "broccoli"] })?.wares).toEqual(["purjo", "dill"]);
  // The household in these tests is allergic to milk.
  expect(asked(some(12), { useUp: ["grädde", "Anna Andersson", "purjo 070-1234567"] })).toBeUndefined();
  expect(asked([], { useUp: [] })?.wares).toBeUndefined();
  expect(asked([], { useUp: ["purjo"], fisk: 0, vego: 0, kyckling: 0, nöt: 0, fläsk: 0 })).toBeUndefined();
});
