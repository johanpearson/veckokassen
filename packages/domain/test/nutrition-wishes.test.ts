import { expect, test } from "vitest";
import { type Frequencies, type PlannableRecipe, type RecipeTag, type StyleWishes, suggest, type SuggestionRequest } from "../src/index.ts";

const rice: PlannableRecipe["ingredients"][number] = { status: "clear", original: "ris", item: "ris", amount: null, unit: null };
/** "fisk 1", "fisk 2" and so on. */
const many = (count: number, tag: RecipeTag, changes: Partial<PlannableRecipe> = {}) =>
  Array.from({ length: count }, (_, index): PlannableRecipe => ({ id: `${tag} ${index + 1}`, tags: [tag], minutes: 45, servings: 4, ingredients: [rice], statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes }));

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const noStyle: StyleWishes = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
type Wishes = Pick<SuggestionRequest, "recipes"> & Partial<Pick<SuggestionRequest, "priceLevel" | "exclusions">> & { readonly frequencies?: Partial<Frequencies>; readonly styles: Partial<StyleWishes> };
function suggested({ frequencies, styles, ...others }: Wishes) {
  const answer = suggest({ dinners: 7, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...others, frequencies: { ...free, ...frequencies }, styles: { ...noStyle, ...styles } });
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return { ...answer, all: [...answer.week, ...answer.others] };
}
const countOf = (ids: readonly string[], type: keyof typeof contents | "snabb" | "vego" | "fisk") => ids.filter((id) => id.startsWith(type)).length;

const grams = (item: string, amount: number): PlannableRecipe["ingredients"][number] => ({ status: "clear", original: `${amount} g ${item}`, item, amount, unit: "g" });
/** For four, and without a main ware, so that variation does not decide. From the values in foods.ts: about 180, 600, 750 and 580 kcal a portion. */
const contents = {
  kalorisnål: [grams("ris", 200)],
  proteinrik: [grams("keso", 2400)],
  fiberrik: [grams("havregryn", 800)],
  inget: [grams("smör", 300)],
};
const holding = (count: number, kind: keyof typeof contents, changes: Partial<PlannableRecipe> = {}) => many(count, "annat", { ingredients: contents[kind], ...changes }).map((each) => ({ ...each, id: `${kind} ${each.id}` }));
const fatty = holding(20, "inget");

test.each(["kalorisnål", "proteinrik", "fiberrik"] as const)("BR-4-E %s kommer först, och de andra fyller på när de inte räcker", (trait) => {
  for (const priceLevel of ["any", "budget", "cheapest"] as const) {
    const { week, all } = suggested({ recipes: [...fatty, ...holding(9, trait)], styles: { [trait]: true }, priceLevel });
    expect(countOf(week, trait)).toBe(7);
    expect([countOf(all, trait), countOf(all, "inget")]).toEqual([9, 3]);
  }
});

test("BR-4-E räcker med ett av önskemålen, även ihop med en stil", () => {
  const recipes = [...fatty, ...holding(4, "kalorisnål"), ...holding(4, "inget", { minutes: 20 }).map((each) => ({ ...each, id: `snabb ${each.id}` }))];
  const { all } = suggested({ recipes, styles: { kalorisnål: true, snabb: true } });
  expect([countOf(all, "kalorisnål"), countOf(all, "snabb")]).toEqual([4, 4]);
});

test("BR-4-E ett recept utan uträknad näring får ingen förtur, men föreslås när det behövs", () => {
  // Nobody knows how much rice it is.
  const unknown = many(9, "vego");
  const wishes = { styles: { kalorisnål: true, proteinrik: true, fiberrik: true } };
  expect(countOf(suggested({ ...wishes, recipes: [...unknown, ...holding(12, "kalorisnål")] }).all, "vego")).toBe(0);
  expect(countOf(suggested({ ...wishes, recipes: [...unknown, ...holding(3, "kalorisnål")] }).all, "vego")).toBe(9);
});

test("BR-4-E släpper inte fram en allergi och ändrar inte hur ofta", () => {
  const recipes = [...fatty, ...many(8, "fisk"), ...holding(9, "kalorisnål", { statedAllergies: ["jordnötter"] })];
  const { week, all } = suggested({ recipes, frequencies: { fisk: 2 }, exclusions: { allergies: ["jordnötter"], dislikes: [] }, styles: { kalorisnål: true } });
  expect([countOf(all, "kalorisnål"), countOf(week, "fisk")]).toEqual([0, 2]);
});
