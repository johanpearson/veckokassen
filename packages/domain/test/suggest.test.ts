import { describe, expect, test } from "vitest";
import { type CountedType, countedTypes, type Frequencies, type PlannableRecipe, type RecipeTag, suggest, type SuggestionRequest, type TagRow, typeCounts } from "../src/index.ts";

const row = (item: string): TagRow => ({ status: "clear", original: `1 st ${item}`, item });
const recipe = (id: string, tags: readonly RecipeTag[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags, ingredients: [row("ris")], isSaved: false, wasLastWeek: false, ...changes });
/** "fisk 1", "fisk 2" and so on. */
const many = (count: number, tag: RecipeTag, changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${tag} ${index + 1}`, [tag], changes));

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const nothingExcluded = { allergies: [], dislikes: [] };
const plenty = [...many(8, "fisk"), ...many(8, "vego"), ...many(8, "kyckling"), ...many(8, "nöt"), ...many(8, "fläsk")];

type Wishes = Partial<Omit<SuggestionRequest, "frequencies">> & { readonly frequencies?: Partial<Frequencies> };
const ask = ({ frequencies, ...others }: Wishes) => suggest({ recipes: plenty, dinners: 7, exclusions: nothingExcluded, seed: 1, ...others, frequencies: { ...free, ...frequencies } });
/** For when there must be a week. */
function suggested(wishes: Wishes) {
  const answer = ask(wishes);
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return { ...answer, all: [...answer.week, ...answer.others] };
}
const countOf = (ids: readonly string[], type: string) => ids.filter((id) => id.startsWith(type)).length;

test("BR-1-B fisk 2 gånger ger exakt 2 fiskrätter i veckan", () => {
  const { week } = suggested({ frequencies: { fisk: 2 } });
  expect(week).toHaveLength(7);
  expect(countOf(week, "fisk")).toBe(2);
});

test("BR-1-B en rätt med två mattyper räknas i båda", () => {
  const recipes = [...many(1, "nöt"), recipe("båda", ["nöt", "fläsk"]), ...many(6, "vego")];
  expect(suggested({ recipes, frequencies: { nöt: 1, fläsk: 1 } }).week).toContain("båda");
  expect(ask({ recipes, frequencies: { nöt: 0, fläsk: 1 } })).toBe("tooFew");
});

test("BR-2-A med 7 middagar föreslås 12 olika recept, och inget av en mattyp som är 0", () => {
  const { all } = suggested({ frequencies: { fisk: 0, vego: 2 } });
  expect(new Set(all).size).toBe(12);
  expect(countOf(all, "fisk")).toBe(0);
});

test("BR-2-A de andra förslagen är bara sådana som får plats i en vecka som följer valen", () => {
  const { others } = suggested({ frequencies: { fisk: 3, vego: 2, kyckling: 2 } });
  expect(others).toHaveLength(5);
  expect(countOf(others, "nöt") + countOf(others, "fläsk")).toBe(0);
});

test("BR-2-A räcker recepten till veckan men inte till 12 förslag kommer de som finns", () => {
  expect(suggested({ recipes: many(8, "vego") }).all).toHaveLength(8);
});

test("BR-2-A valen som är fler än middagarna går inte", () => {
  expect(ask({ dinners: 4, frequencies: { fisk: 3, vego: 2 } })).toBe("tooFew");
  expect(ask({ recipes: many(6, "vego") })).toBe("tooFew");
});

test("BR-10-A samma slumptal ger samma förslag, i vilken ordning recepten än kommer, och ett annat ger andra", () => {
  const first = ask({ seed: 5 });
  expect(ask({ seed: 5, recipes: plenty.toReversed() })).toEqual(first);
  expect(ask({ seed: 6 })).not.toEqual(first);
});

test("SYN-3-A det som är uteslutet föreslås aldrig, BR-11-D inte heller det som är osäkert", () => {
  const left = [
    recipe("jordnötter", ["vego"], { ingredients: [row("jordnötssmör")] }),
    recipe("ogillat", ["vego"], { ingredients: [row("koriander")] }),
    recipe("osäker rad", ["vego"], { ingredients: [row("ris"), { status: "unsure", original: "en näve ris" }] }),
    recipe("osäker mattyp", ["enkel"]),
  ];
  const { all } = suggested({ recipes: [...left, ...many(8, "vego")], exclusions: { allergies: ["jordnötter"], dislikes: ["koriander"] } });
  expect(all.toSorted()).toEqual(many(8, "vego").map(({ id }) => id));
});

describe("BR-12-A hjärtmärkta recept", () => {
  /** How many of the 12, and of the week, that have a heart. */
  const hearts = (saved: number, others: number) => {
    const recipes = [...many(saved, "vego", { isSaved: true }), ...many(others, "nöt")];
    return Array.from({ length: 50 }, (_, seed) => {
      const { week, all } = suggested({ recipes, seed });
      return { week: countOf(week, "vego"), all: countOf(all, "vego") };
    });
  };
  const average = (numbers: readonly number[]) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;

  test("får förtur till hälften av förslagen", () => {
    for (const { all } of hearts(6, 100)) expect(all).toBeGreaterThanOrEqual(6);
  });

  test("tar inte mer än hälften när de är få av alla recept", () => {
    const found = hearts(10, 1000);
    // 1 of 101 among the other half.
    expect(average(found.map(({ all }) => all))).toBeLessThan(6.2);
    expect(average(found.map(({ week }) => week))).toBeLessThan(4);
  });

  test("ändrar inte hur ofta", () => {
    const recipes = [...many(8, "fisk", { isSaved: true }), ...many(8, "nöt")];
    expect(countOf(suggested({ recipes, frequencies: { fisk: 1 } }).week, "fisk")).toBe(1);
  });
});

describe("BR-2-A recept från förra veckan", () => {
  test("föreslås inte när andra räcker, inte ens med hjärta", () => {
    const recipes = [...many(7, "vego", { wasLastWeek: true, isSaved: true }), ...many(12, "nöt")];
    expect(countOf(suggested({ recipes }).all, "vego")).toBe(0);
  });

  test("kommer efter de andra när de behövs", () => {
    const recipes = [...many(7, "vego", { wasLastWeek: true, isSaved: true }), ...many(8, "nöt")];
    const { week, others } = suggested({ recipes });
    expect(countOf(week, "vego")).toBe(0);
    expect(others.map((id) => id.split(" ")[0])).toEqual(["nöt", "vego", "vego", "vego", "vego"]);
  });

  test("används när veckan inte går ihop annars", () => {
    const recipes = [...many(2, "fisk", { wasLastWeek: true }), ...many(12, "nöt")];
    expect(countOf(suggested({ recipes, frequencies: { fisk: 2 } }).week, "fisk")).toBe(2);
  });
});

test("BR-1-B räknar hur många det är och hur många det skulle vara", () => {
  const recipes = [...many(3, "fisk"), recipe("båda", ["nöt", "fläsk"])];
  expect(typeCounts(recipes, { fisk: 2, vego: 1, kyckling: 0, nöt: 1, fläsk: null })).toEqual([
    { type: "fisk", count: 3, wanted: 2 },
    { type: "vego", count: 0, wanted: 1 },
    { type: "kyckling", count: 0, wanted: 0 },
    { type: "nöt", count: 1, wanted: 1 },
  ]);
});

/** Written by hand. "has" is not taken from the app's own list. */
const wares = [
  { item: "ris", has: [] },
  { item: "smör", has: ["mjölk"] },
  { item: "jordnötssmör", has: ["jordnötter"] },
  { item: "äggula", has: ["ägg"] },
  { item: "morötter", has: ["morot"] },
] as const;
const kinds: readonly (readonly RecipeTag[])[] = [["fisk"], ["vego"], ["kyckling"], ["nöt"], ["fläsk"], ["nöt", "fläsk"], ["annat"]];

/** Tries every choice of recipes, so that "tooFew" is checked by something else than the planner. */
function hasWeek(recipes: readonly PlannableRecipe[], { dinners, frequencies }: Pick<SuggestionRequest, "dinners" | "frequencies">): boolean {
  if (dinners === 0) return countedTypes.every((type) => !frequencies[type]);
  if (recipes.length < dinners) return false;
  const [first, ...rest] = recipes;
  if (!first) return false;
  const left = Object.fromEntries(countedTypes.map((type) => [type, frequencies[type] === null ? null : frequencies[type] - (first.tags.includes(type) ? 1 : 0)])) as Record<CountedType, number | null>;
  const fits = countedTypes.every((type) => (left[type] ?? 0) >= 0);
  return (fits && hasWeek(rest, { dinners: dinners - 1, frequencies: left as Frequencies })) || hasWeek(rest, { dinners, frequencies });
}

test("BR-1-B, SYN-3-A, V1 med 1 000 slumpade val följs varje frekvens och uteslutning, eller så går det verkligen inte", () => {
  // The same numbers every time, so that a failure can be repeated.
  let state = 55;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  const oneOf = <T>(all: readonly T[]) => all[below(all.length)] as T;
  const counts = { week: 0, tooFew: 0 };
  for (let seed = 0; seed < 1000; seed += 1) {
    const pool = Array.from({ length: 5 + below(14) }, (_, index) => {
      const ware = oneOf(wares);
      return { has: ware.has as readonly string[], recipe: recipe(`${index}`, oneOf(kinds), { ingredients: [row(ware.item)], isSaved: below(3) === 0, wasLastWeek: below(4) === 0 }) };
    });
    const frequencies = Object.fromEntries(countedTypes.map((type) => [type, oneOf([0, 1, 1, 2, 3, null, null, null, null])])) as unknown as Frequencies;
    const exclusions = { allergies: oneOf([[], [], ["mjölk"], ["jordnötter", "ägg"]] as const), dislikes: oneOf([[], [], ["morot"]]) };
    const wishes = { dinners: 1 + below(7), frequencies };
    const excluded: readonly string[] = [...exclusions.allergies, ...exclusions.dislikes];
    const allowed = pool.filter(({ has }) => !has.some((each) => excluded.includes(each))).map((each) => each.recipe);
    const answer = suggest({ recipes: pool.map((each) => each.recipe), exclusions, seed, ...wishes });
    const about = JSON.stringify({ seed, wishes, exclusions, answer });

    if (answer === "tooFew") {
      counts.tooFew += 1;
      expect(hasWeek(allowed, wishes), about).toBe(false);
      continue;
    }
    counts.week += 1;
    const recipesOf = (ids: readonly string[]) => ids.map((id) => allowed.find((each) => each.id === id));
    const week = recipesOf(answer.week);
    const all = recipesOf([...answer.week, ...answer.others]);
    expect(week, about).toHaveLength(wishes.dinners);
    expect(new Set(all).size, about).toBe(all.length);
    expect(all, about).not.toContain(undefined);
    for (const type of countedTypes) {
      const frequency = frequencies[type];
      if (frequency !== null) expect(week.filter((each) => each?.tags.includes(type)).length, `${type} ${about}`).toBe(frequency);
      if (frequency === 0) expect(all.filter((each) => each?.tags.includes(type)), about).toEqual([]);
    }
  }
  expect(Math.min(counts.week, counts.tooFew)).toBeGreaterThan(200);
});
