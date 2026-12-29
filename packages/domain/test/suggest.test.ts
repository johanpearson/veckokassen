import { describe, expect, test } from "vitest";
import { type CountedType, countedTypes, limitsOf, type Frequencies, type PlannableRecipe, type RecipeTag, replacementFor, type StyleWishes, suggest, type SuggestionRequest, type Swap, typeCounts, wishedStyles } from "../src/index.ts";

const row = (item: string): PlannableRecipe["ingredients"][number] => ({ status: "clear", original: item, item, amount: null, unit: null });
const recipe = (id: string, tags: readonly RecipeTag[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags, minutes: 45, servings: 4, ingredients: [row("ris")], statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
/** "fisk 1", "fisk 2" and so on. */
const many = (count: number, tag: RecipeTag, changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${tag} ${index + 1}`, [tag], changes));

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const noStyle: StyleWishes = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const plenty = [...many(8, "fisk"), ...many(8, "vego"), ...many(8, "kyckling"), ...many(8, "nöt"), ...many(8, "fläsk")];

type Wishes = Partial<Omit<SuggestionRequest, "frequencies" | "styles">> & { readonly frequencies?: Partial<Frequencies>; readonly styles?: Partial<StyleWishes> };
/** Seven dinners without other choices, except the given ones. */
const requestOf = ({ frequencies, styles, ...others }: Wishes): SuggestionRequest => ({ recipes: plenty, dinners: 7, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...others, frequencies: { ...free, ...frequencies }, styles: { ...noStyle, ...styles } });
const ask = (wishes: Wishes) => suggest(requestOf(wishes));
const easing = (wishes: Wishes) => limitsOf(requestOf(wishes)).easing;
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
    recipe("källan anger allergin", ["vego"], { statedAllergies: ["jordnötter"] }),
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
    const recipes = [...many(7, "vego", { weeksAgo: 1, isSaved: true }), ...many(12, "nöt")];
    expect(countOf(suggested({ recipes }).all, "vego")).toBe(0);
  });

  test("kommer efter de andra när de behövs", () => {
    const recipes = [...many(7, "vego", { weeksAgo: 1, isSaved: true }), ...many(8, "nöt")];
    const { week, others } = suggested({ recipes });
    expect(countOf(week, "vego")).toBe(0);
    expect(others.map((id) => id.split(" ")[0])).toEqual(["nöt", "vego", "vego", "vego", "vego"]);
  });

  test("används när veckan inte går ihop annars", () => {
    const recipes = [...many(2, "fisk", { weeksAgo: 1 }), ...many(12, "nöt")];
    expect(countOf(suggested({ recipes, frequencies: { fisk: 2 } }).week, "fisk")).toBe(2);
  });
});

describe("BR-1-C recept med vald stil", () => {
  const styled = (count: number, tags: readonly RecipeTag[], changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`stil ${String(tags)} ${index}`, tags, changes));

  test.each([
    ["snabb", styled(9, ["vego"], { minutes: 30 })],
    ["enkel", styled(9, ["vego", "enkel"])],
    ["långkok", styled(9, ["vego", "långkok"])],
    ["matlåda", styled(9, ["vego", "matlåda"])],
  ] as const)("%s kommer först, och de andra fyller på när de inte räcker", (style, recipes) => {
    const { week, all } = suggested({ recipes: [...plenty, ...recipes], styles: { [style]: true } });
    expect(countOf(week, "stil")).toBe(7);
    expect(all.map((id) => id.startsWith("stil"))).toEqual([...Array(9).fill(true), ...Array(3).fill(false)]);
  });

  test("räcker med en av de valda stilarna", () => {
    const recipes = [...plenty, ...styled(4, ["vego", "enkel"]), ...styled(4, ["vego", "långkok"])];
    const { all } = suggested({ recipes, styles: { enkel: true, långkok: true } });
    expect([countOf(all, "stil vego,enkel"), countOf(all, "stil vego,långkok")]).toEqual([4, 4]);
  });

  test("ändrar inte hur ofta", () => {
    const recipes = [...plenty, ...styled(9, ["fisk", "enkel"])];
    const { week } = suggested({ recipes, frequencies: { fisk: 2 }, styles: { enkel: true } });
    expect([countOf(week, "stil"), countOf(week, "fisk")]).toEqual([2, 0]);
  });

  test("går före hjärtan, men bland dem med stilen får hjärtan förtur", () => {
    const recipes = [...many(9, "nöt", { isSaved: true }), ...styled(12, ["vego", "enkel"]), recipe("hjärta", ["vego", "enkel"], { isSaved: true })];
    const { week, all } = suggested({ recipes, styles: { enkel: true } });
    expect(countOf(all, "nöt")).toBe(0);
    expect(week).toContain("hjärta");
  });

  test("kommer efter de andra när de låg i förra veckan", () => {
    const recipes = [...many(12, "nöt"), ...styled(9, ["vego", "enkel"], { weeksAgo: 1 })];
    expect(countOf(suggested({ recipes, styles: { enkel: true } }).all, "stil")).toBe(0);
  });
});

describe("BR-2-C byt", () => {
  const swapped = ({ recipeId, isInWeek = false, taken = [], ...wishes }: Wishes & Partial<Swap> & Pick<Swap, "recipeId">) => replacementFor(requestOf(wishes), { recipeId, isInWeek, taken });

  test("ger inte tillbaka receptet självt eller något som redan är visat eller bortbytt", () => {
    const recipes = many(4, "vego");
    expect(swapped({ recipes, dinners: 1, recipeId: "vego 1", taken: ["vego 2", "vego 4"] })).toBe("vego 3");
    expect(swapped({ recipes, dinners: 1, recipeId: "vego 1", taken: ["vego 2", "vego 3", "vego 4"] })).toBeUndefined();
  });

  test("ger ett recept i veckan samma mattyper", () => {
    const recipes = [...many(9, "nöt"), ...many(9, "fläsk"), recipe("båda 1", ["nöt", "fläsk"]), recipe("båda 2", ["enkel", "nöt", "fläsk"])];
    expect(swapped({ recipes, recipeId: "båda 1", isInWeek: true })).toBe("båda 2");
    expect(swapped({ recipes, recipeId: "nöt 1", isInWeek: true })).toMatch(/^nöt/);
    expect(swapped({ recipes, recipeId: "båda 1", isInWeek: true, taken: ["båda 2"] })).toBeUndefined();
  });

  test("följer valen: hur ofta, uteslutet och osäkra rader", () => {
    const recipes = [
      recipe("gammalt", ["vego"]),
      recipe("fisk", ["fisk"]),
      recipe("jordnötter", ["vego"], { ingredients: [row("jordnötssmör")] }),
      recipe("osäker rad", ["vego"], { ingredients: [row("ris"), { status: "unsure", original: "en näve ris" }] }),
    ];
    const choices: Wishes = { recipes, dinners: 1, frequencies: { fisk: 0 }, exclusions: { allergies: ["jordnötter"], dislikes: [] } };
    for (const isInWeek of [true, false]) expect(swapped({ ...choices, recipeId: "gammalt", isInWeek })).toBeUndefined();
  });

  test("ger bara ett recept utanför veckan som får plats i en vecka som följer valen", () => {
    const recipes = [...many(4, "fisk"), ...many(3, "vego"), ...many(3, "kyckling"), ...many(9, "nöt")];
    const taken = ["fisk 1", "fisk 2", "fisk 3", "vego 1", "vego 2", "kyckling 1", "kyckling 2"];
    const answer = swapped({ recipes, frequencies: { fisk: 3, vego: 2, kyckling: 2 }, recipeId: "fisk 1", taken });
    expect(["fisk 4", "vego 3", "kyckling 3"]).toContain(answer);
  });

  test("tar den valda stilen först, och förra veckans recept sist", () => {
    const recipes = [recipe("gammalt", ["vego"]), recipe("förra", ["vego", "enkel"], { weeksAgo: 1 }), ...many(5, "vego"), recipe("enkelt", ["vego", "enkel"])];
    const wishes: Wishes = { recipes, dinners: 1, styles: { enkel: true } };
    expect(swapped({ ...wishes, recipeId: "gammalt" })).toBe("enkelt");
    expect(swapped({ ...wishes, recipeId: "gammalt", taken: ["enkelt"] })).toMatch(/^vego/);
  });
});

test("BR-1-B räknar hur många det är och hur många det skulle vara", () => {
  const recipes = [...many(3, "fisk"), recipe("båda", ["nöt", "fläsk"])];
  expect(typeCounts(recipes, { fisk: 2, vego: 1, kyckling: 0, nöt: 1, fläsk: null })).toEqual([
    { type: "fisk", count: 3, wanted: 2, isAtLeast: false, isFollowed: false },
    { type: "vego", count: 0, wanted: 1, isAtLeast: false, isFollowed: false },
    { type: "kyckling", count: 0, wanted: 0, isAtLeast: false, isFollowed: true },
    { type: "nöt", count: 1, wanted: 1, isAtLeast: false, isFollowed: true },
  ]);
});

describe("BR-2-D förklarar vad som begränsar", () => {
  test("det val som ger flest recept när man lättar på det begränsar mest", () => {
    const recipes = [...many(2, "fisk"), ...many(4, "vego"), ...many(9, "nöt")];
    expect(easing({ recipes, frequencies: { vego: 0, nöt: 0 } })).toEqual({ eased: [{ kind: "frequency", type: "nöt", from: 0, isAtLeast: false }], count: 11 });
  });

  test("för få fiskrätter: utan valet passar alla recept", () => {
    expect(easing({ recipes: [...many(2, "fisk"), ...many(9, "nöt")], frequencies: { fisk: 3 } })).toEqual({ eased: [{ kind: "frequency", type: "fisk", from: 3, isAtLeast: false }], count: 11 });
    expect(easing({ recipes: [...many(2, "fisk"), ...many(9, "nöt")], frequencies: { fisk: 3, atLeast: ["fisk"] } })).toEqual({ eased: [{ kind: "frequency", type: "fisk", from: 3, isAtLeast: true }], count: 11 });
  });

  test("något ni ogillar", () => {
    const recipes = [...many(5, "vego"), ...many(6, "vego", { ingredients: [row("koriander")] }), ...many(1, "vego", { ingredients: [row("oliver")] })];
    expect(easing({ recipes, exclusions: { allergies: [], dislikes: ["oliver", "koriander"] } })).toEqual({ eased: [{ kind: "dislike", name: "koriander" }], count: 11 });
  });

  test("när inget enskilt val räcker kommer bara de som behövs tillsammans", () => {
    const recipes = [...many(9, "fisk"), ...many(9, "vego"), ...many(9, "kyckling"), ...many(9, "nöt"), ...many(1, "vego", { ingredients: [row("oliver")] })];
    const answer = easing({ recipes, frequencies: { fisk: 3, vego: 3, kyckling: 3, nöt: 3 }, exclusions: { allergies: [], dislikes: ["oliver"] } });
    expect(answer?.eased).toHaveLength(2);
    expect(answer?.eased.map(({ kind }) => kind)).toEqual(["frequency", "frequency"]);
  });

  test("färre middagar är sista utvägen", () => {
    expect(easing({ recipes: many(5, "vego") })).toEqual({ eased: [{ kind: "dinners", from: 7, to: 5 }], count: 5 });
    expect(easing({ recipes: many(2, "vego"), frequencies: { vego: 0 } })).toEqual({ eased: [{ kind: "dinners", from: 7, to: 2 }, { kind: "frequency", type: "vego", from: 0, isAtLeast: false }], count: 2 });
  });

  test("en allergi lättas aldrig, inte ens när den ensam begränsar", () => {
    const exclusions = { allergies: ["jordnötter"], dislikes: ["jordnötter"] } as const;
    expect(easing({ recipes: many(9, "vego", { ingredients: [row("jordnötter")] }), exclusions })).toBeUndefined();
    expect(easing({ recipes: [...many(8, "vego"), ...many(9, "vego", { ingredients: [row("jordnötter")] })], exclusions })).toBeUndefined();
  });
});

/** Written by hand. "has" is not taken from the app's own list. */
const wares = [
  { item: "ris", has: ["ris"] },
  { item: "smör", has: ["mjölk"] },
  { item: "jordnötssmör", has: ["jordnötter"] },
  { item: "äggula", has: ["ägg"] },
  { item: "morötter", has: ["morot"] },
] as const;
const kinds: readonly (readonly RecipeTag[])[] = [["fisk"], ["vego"], ["kyckling"], ["nöt"], ["fläsk"], ["nöt", "fläsk"], ["annat"]];

type WeekToFill = Pick<SuggestionRequest, "dinners" | "frequencies">;

/** The week has the first recipe, and any of the others. */
function hasWeekWith(first: PlannableRecipe, others: readonly PlannableRecipe[], { dinners, frequencies }: WeekToFill): boolean {
  const { atLeast = [] } = frequencies;
  const left = Object.fromEntries(countedTypes.map((type) => [type, frequencies[type] === null ? null : frequencies[type] - (first.tags.includes(type) ? 1 : 0)])) as Record<CountedType, number | null>;
  const fits = countedTypes.every((type) => (left[type] ?? 0) >= 0);
  // With enough of a kind that has a least number, any number of it can follow.
  const free = Object.fromEntries(atLeast.filter((type) => left[type] === 0 && frequencies[type] !== 0).map((type) => [type, null]));
  return fits && hasWeek(others, { dinners: dinners - 1, frequencies: { ...left, ...free, atLeast } as Frequencies });
}

/** Tries every choice of recipes, so that the planner is checked by something else than itself. */
function hasWeek(recipes: readonly PlannableRecipe[], week: WeekToFill): boolean {
  if (week.dinners === 0) return countedTypes.every((type) => !week.frequencies[type]);
  const [first, ...rest] = recipes;
  if (!first || recipes.length < week.dinners) return false;
  return hasWeekWith(first, rest, week) || hasWeek(rest, week);
}

/** The same numbers every time, so that a failure can be repeated. */
function randomFrom(start: number) {
  let state = start;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  return { below, oneOf: <T>(all: readonly T[]) => all[below(all.length)] as T };
}
const randomFrequencies = (oneOf: <T>(all: readonly T[]) => T) => ({ ...Object.fromEntries(countedTypes.map((type) => [type, oneOf([0, 1, 1, 2, 3, null, null, null, null])])), atLeast: countedTypes.filter(() => oneOf([true, false])) }) as unknown as Frequencies;
/** Written by hand, and not taken from typeCounts. */
const follows = (count: number, type: CountedType, { [type]: wanted, atLeast }: Frequencies) => wanted === null || count === wanted || (wanted > 0 && count > wanted && atLeast?.includes(type) === true);

test("BR-1-B, BR-1-C, BR-1-D, SYN-3-A, V1 med 1 000 slumpade val följs varje frekvens och uteslutning, eller så går det verkligen inte", () => {
  const { below, oneOf } = randomFrom(55);
  const counts = { week: 0, tooFew: 0 };
  for (let seed = 0; seed < 1000; seed += 1) {
    const pool = Array.from({ length: 5 + below(14) }, (_, index) => {
      const ware = oneOf(wares);
      return { has: ware.has as readonly string[], recipe: recipe(`${index}`, [...oneOf(kinds), ...oneOf([[], ["enkel"], ["långkok", "matlåda"]] as const)], { minutes: oneOf([20, 45]), ingredients: [row(ware.item)], isSaved: below(3) === 0, isReserve: below(3) === 0, weeksAgo: oneOf([1, 2, 3, 4, ...Array<undefined>(12).fill(undefined)] as const) }) };
    });
    const frequencies = randomFrequencies(oneOf);
    const exclusions = { allergies: oneOf([[], [], ["mjölk"], ["jordnötter", "ägg"]] as const), dislikes: oneOf([[], [], ["morot"]]) };
    const styles = Object.fromEntries(wishedStyles.map((style) => [style, below(3) === 0])) as unknown as StyleWishes;
    const wishes = { dinners: 1 + below(7), frequencies };
    const excluded: readonly string[] = [...exclusions.allergies, ...exclusions.dislikes];
    const allowed = pool.filter(({ has }) => !has.some((each) => excluded.includes(each))).map((each) => each.recipe);
    const request = { recipes: pool.map((each) => each.recipe), exclusions, styles, seed, priceLevel: oneOf(["any", "budget", "cheapest"] as const), portions: 2, lunchboxes: 0, ...wishes };
    const answer = suggest(request);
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
      expect(follows(week.filter((each) => each?.tags.includes(type)).length, type, frequencies), `${type} ${about}`).toBe(true);
      if (frequency === 0) expect(all.filter((each) => each?.tags.includes(type)), about).toEqual([]);
    }
  }
  expect(Math.min(counts.week, counts.tooFew)).toBeGreaterThan(200);
});

test("BR-2-C med 1 000 slumpade val följer veckan fortfarande valen när ett recept i den har bytts", () => {
  const { below, oneOf } = randomFrom(56);
  let swaps = 0;
  for (let seed = 0; seed < 1000; seed += 1) {
    const recipes = Array.from({ length: 20 }, (_, index) => recipe(`${index}`, oneOf(kinds), { weeksAgo: oneOf([1, 2, 3, 4, ...Array<undefined>(12).fill(undefined)] as const) }));
    const frequencies = randomFrequencies(oneOf);
    const request = requestOf({ recipes, dinners: 1 + below(7), frequencies, seed });
    const answer = suggest(request);
    if (answer === "tooFew") continue;
    const recipeId = oneOf(answer.week);
    const replacement = replacementFor(request, { recipeId, isInWeek: true, taken: answer.week });
    if (!replacement) continue;
    swaps += 1;
    const after = recipes.filter(({ id }) => id === replacement || (id !== recipeId && answer.week.includes(id)));
    expect(after).toHaveLength(answer.week.length);
    expect(countedTypes.filter((type) => !follows(after.filter(({ tags }) => tags.includes(type)).length, type, frequencies)), JSON.stringify({ request, answer, recipeId, replacement })).toEqual([]);
  }
  expect(swaps).toBeGreaterThan(200);
});

/** Counts the recipes that are in some week, by trying every week. */
const fitting = ({ recipes, exclusions, ...choices }: SuggestionRequest, has: ReadonlyMap<string, readonly string[]>) => {
  const excluded: readonly string[] = [...exclusions.allergies, ...exclusions.dislikes];
  const allowed = recipes.filter(({ id }) => !has.get(id)?.some((each) => excluded.includes(each)));
  return allowed.filter((first) => hasWeekWith(first, allowed.filter((each) => each !== first), choices)).length;
};
const withChange = (request: SuggestionRequest, change: Partial<SuggestionRequest["frequencies"]>, disliked?: string): SuggestionRequest => ({
  ...request,
  frequencies: { ...request.frequencies, ...change },
  exclusions: { ...request.exclusions, dislikes: request.exclusions.dislikes.filter((name) => name !== disliked) },
});

test("BR-2-D, V1 med 1 000 slumpade val är antalet uträknat rätt, och inget annat val begränsar mer", () => {
  const { below, oneOf } = randomFrom(57);
  const found = { one: 0, several: 0, none: 0 };
  for (let seed = 0; seed < 1000; seed += 1) {
    const pool = Array.from({ length: 3 + below(8) }, (_, index) => {
      const ware = oneOf(wares);
      return { has: ware.has, recipe: recipe(`${index}`, oneOf(kinds), { ingredients: [row(ware.item)] }) };
    });
    const has = new Map(pool.map((each) => [each.recipe.id, each.has]));
    const exclusions = { allergies: oneOf([[], ["mjölk"], ["jordnötter", "ägg"]] as const), dislikes: oneOf([[], ["morot"], ["morot", "ris"]]) };
    const request = requestOf({ recipes: pool.map((each) => each.recipe), dinners: 1 + below(5), frequencies: randomFrequencies(oneOf), exclusions, seed });
    const about = JSON.stringify(request);
    const now = fitting(request, has);
    const singles = [
      ...countedTypes.filter((type) => request.frequencies[type] !== null).map((type) => fitting(withChange(request, { [type]: null }), has)),
      ...exclusions.dislikes.map((name) => fitting(withChange(request, {}, name), has)),
    ];
    const most = Math.max(now, ...singles);
    const { count, easing: answer } = limitsOf(request);
    expect(count, about).toBe(now);
    if (!answer) {
      found.none += 1;
      const allEased = withChange({ ...request, dinners: 1, exclusions: { ...exclusions, dislikes: [] } }, Object.fromEntries(countedTypes.map((type) => [type, null])));
      expect(fitting(allEased, has), about).toBe(now);
      continue;
    }
    found[answer.eased.length === 1 && answer.eased[0]?.kind !== "dinners" ? "one" : "several"] += 1;
    const after = answer.eased.reduce((each, choice) => {
      if (choice.kind === "dinners") return { ...each, dinners: choice.to };
      return choice.kind === "frequency" ? withChange(each, { [choice.type]: null }) : withChange(each, {}, choice.name);
    }, request);
    expect(after.exclusions.allergies).toEqual(exclusions.allergies);
    expect(answer.count, about).toBe(fitting(after, has));
    expect(answer.count, about).toBeGreaterThan(now);
    if (most > now) expect(answer, about).toMatchObject({ eased: [{}], count: most });
  }
  expect(Math.min(...Object.values(found))).toBeGreaterThan(10);
});
