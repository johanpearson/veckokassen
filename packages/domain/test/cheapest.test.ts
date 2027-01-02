import { describe, expect, test } from "vitest";
import { bestFirst, cheaperSwaps, costIn, type Frequencies, forPortions, lunchboxesIn, type PlannableRecipe, type RecipeTag, replacementFor, type ShoppingRow, shoppingList, suggest, type SuggestionRequest, unitNames } from "../src/index.ts";

/** "600 g potatis", or only "salt". */
function row(original: string) {
  const [, amount, word, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { status: "clear" as const, original, item, amount: amount ? Number(amount) : null, unit: unitNames.find((unit) => unit === word) ?? null };
}
/** For two portions. */
const recipe = (id: string, rows: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: rows.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({
  recipes: [],
  dinners: 2,
  frequencies: free,
  styles: { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false },
  exclusions: { allergies: [], dislikes: [] },
  seed: 1,
  priceLevel: "cheapest",
  portions: 2,
  lunchboxes: 0,
  ...changes,
});
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}

/** Two recipes have each, so that no week has more than two with the same main ware. */
const mainWares = ["sej", "gravad lax", "kassler", "köttbullar", "chorizo", "renskav"];

/** What the shopping list says that the week costs. The lunch boxes are spread in the order of the ids. */
function listSum(week: readonly PlannableRecipe[], { portions, lunchboxes }: Pick<SuggestionRequest, "portions" | "lunchboxes">): number {
  const dishes = week.map(({ id, tags }) => ({ id, isSuitable: tags.includes("matlåda") })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const { inDish } = lunchboxesIn(lunchboxes, dishes);
  const rows = week.flatMap((each) => forPortions(each, portions + (inDish.get(each.id) ?? 0)) as readonly ShoppingRow[]);
  return costIn(shoppingList(rows)).toBuy;
}

describe("BR-5-B så billigt som möjligt", () => {
  // What two portions use: 7, 10, 18 and 45 kr.
  const lentils = recipe("linser", ["159 g röda linser"]);
  const cream = recipe("grädde", ["1.67 dl matlagningsgrädde"]);
  const pasta = recipe("pasta", ["600 g pasta"]);
  const shrimps = recipe("räkor", ["200 g räkor"]);

  test("sorterar förslagen efter lägst pris per portion, i vilken ordning recepten än kommer", () => {
    // Uses more than the shrimps, but for twice as many portions.
    const many = recipe("många räkor", ["390 g räkor"], { servings: 4 });
    const recipes = [shrimps, pasta, many, lentils, cream];
    for (const order of [recipes, recipes.toReversed()]) {
      expect(order.toSorted(bestFirst(requestOf({ recipes }))).map(({ id }) => id)).toEqual(["linser", "grädde", "pasta", "många räkor", "räkor"]);
      // The week is what is cheapest to buy.
      expect(suggested({ recipes: order, dinners: 1 })).toEqual({ week: ["grädde"], others: ["linser", "pasta", "många räkor", "räkor"] });
    }
  });

  test("väljer veckan efter hela listans summa, där en delad förpackning räknas en gång", () => {
    // Each pair of potatoes is one bag of 28 kr. The others use less, but cost 15 + 18 kr or more to buy.
    const recipes = [
      recipe("potatis 1", ["900 g potatis"]),
      recipe("potatis 2", ["900 g potatis"]),
      recipe("lite pasta", ["50 g pasta"]),
      recipe("lite nudlar", ["25 g äggnudlar"]),
      recipe("lite ris", ["50 g ris"]),
    ];
    expect(suggested({ recipes }).week.toSorted()).toEqual(["potatis 1", "potatis 2"]);
    expect(suggested({ recipes, priceLevel: "any", seed: 3 }).week.toSorted()).not.toEqual(["potatis 1", "potatis 2"]);
  });

  test("en vara utan pris räknas som dyrare än de flesta, så att receptet inte ser billigt ut", () => {
    const unknown = recipe("okänt", ["1 st drakfrukt", "1 g salt"]);
    const { week, others } = suggested({ recipes: [unknown, shrimps, pasta, cream] });
    expect(week).toEqual(["grädde", "pasta"]);
    expect(others).toEqual(["räkor", "okänt"]);
    // A pinch of salt has no price anywhere, and is not missed.
    expect(suggested({ recipes: [recipe("nypa", ["159 g röda linser", "salt"]), unknown, shrimps], dinners: 1 }).week).toEqual(["nypa"]);
  });

  test("hur ofta och förra veckan går före priset, men inte en vald stil som kostar mer än 10 procent extra", () => {
    const recipes = [
      recipe("dyr fisk", ["500 g laxfilé"], { tags: ["fisk"] }),
      recipe("dyrare fisk", ["1 kg laxfilé"], { tags: ["fisk"] }),
      recipe("enkel", ["500 g nötfärs"], { tags: ["vego", "enkel"] }),
      recipe("förra", ["1 g salt"], { weeksAgo: 1 }),
      lentils,
    ];
    const styles = { snabb: false, enkel: true, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
    expect(suggested({ recipes, frequencies: { ...free, fisk: 1 } }).week.toSorted()).toEqual(["dyr fisk", "linser"]);
    expect(suggested({ recipes, frequencies: { ...free, fisk: 1 }, styles }).week.toSorted()).toEqual(["dyr fisk", "linser"]);
    expect(suggested({ recipes }).week).not.toContain("förra");
  });

  test("ett hjärta ändrar inte ordningen", () => {
    // Without the choice, the second place is for a recipe with a heart.
    const { week, others } = suggested({ recipes: [lentils, pasta, cream, { ...shrimps, isSaved: true }], dinners: 1 });
    expect({ week, others }).toEqual({ week: ["grädde"], others: ["linser", "pasta", "räkor"] });
  });

  // 140, 148 and 164 kr.
  const near = [recipe("billigast", ["1 kg högrev"]), recipe("nästan", ["1 kg högrev", "1 st citron"]), recipe("dyrare", ["1 kg högrev", "1 st avokado", "1 st mozzarella"])];
  const withHeart = (id: string, recipes: readonly PlannableRecipe[]) => recipes.map((each) => ({ ...each, isSaved: each.id === id }));

  test("BR-5-C bland veckor som kostar högst 10 procent mer än den billigaste går den med flest hjärtan först", () => {
    expect(suggested({ recipes: near, dinners: 1 }).week).toEqual(["billigast"]);
    expect(suggested({ recipes: withHeart("nästan", near), dinners: 1 }).week).toEqual(["nästan"]);
    expect(suggested({ recipes: withHeart("dyrare", near), dinners: 1 }).week).toEqual(["billigast"]);
  });

  test("BR-5-C vald stil går före ett hjärta", () => {
    const styles = { ...requestOf({}).styles, enkel: true };
    const recipes = withHeart("nästan", near).map((each) => (each.id === "billigast" ? { ...each, tags: ["vego", "enkel"] as const } : each));
    expect(suggested({ recipes, dinners: 1, styles }).week).toEqual(["billigast"]);
  });

  test("BR-2-A en ny vecka är en annan inom samma 10 procent, med så få av de visade rätterna som möjligt", () => {
    expect(suggested({ recipes: near, dinners: 1, seenWeeks: [["billigast"]] }).week).toEqual(["nästan"]);
    const four = [...near.slice(0, 1), recipe("lika", ["1 kg högrev"]), recipe("lime 1", ["1 kg högrev", "1 st lime"]), recipe("lime 2", ["1 kg högrev", "1 st lime"])];
    expect(suggested({ recipes: four, seenWeeks: [["billigast", "lika"]] }).week.toSorted()).toEqual(["lime 1", "lime 2"]);
  });

  test("BR-2-A finns ingen annan vecka inom 10 procent blir det den billigaste igen", () => {
    expect(suggested({ recipes: near, dinners: 1, seenWeeks: [["billigast"], ["nästan"]] }).week).toEqual(["billigast"]);
  });

  test("BR-3-B matlådorna räknas in, även för en rätt som inte är märkt", () => {
    // For 2 portions the pasta is 15 kr and the lentils 22 kr. With six lunch boxes the pasta is 60 kr, and the lentils are still one bag.
    const recipes = [recipe("linser", ["125 g röda linser"]), recipe("pasta", ["500 g pasta"])];
    expect(suggested({ recipes, dinners: 1 }).week).toEqual(["pasta"]);
    expect(suggested({ recipes, dinners: 1, lunchboxes: 6 }).week).toEqual(["linser"]);
  });

  test("Byt ger det billigaste per portion av samma mattyp", () => {
    const swap = { recipeId: "räkor", isInWeek: true, taken: ["linser"] };
    expect(replacementFor(requestOf({ recipes: [shrimps, pasta, cream, lentils] }), swap)).toBe("grädde");
  });
});

/** The same numbers every time, so that a failure can be repeated. */
function randomFrom(start: number) {
  let state = start;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  return { oneOf: <T>(all: readonly T[]) => all[below(all.length)] as T };
}
const wares = ["900 g potatis", "300 g morötter", "250 g pasta", "150 g röda linser", "250 g blandfärs", "300 g laxfilé", "1 dl crème fraiche", "100 g ost", "2 st ägg", "1 burk majs"];
const weeksOf = (recipes: readonly PlannableRecipe[], count: number): PlannableRecipe[][] =>
  count === 0 ? [[]] : recipes.flatMap((first, index) => weeksOf(recipes.slice(index + 1), count - 1).map((week) => [first, ...week]));

test("BR-5-B med 200 slumpade receptbanker blir listan nästan aldrig dyrare än den billigaste av alla veckor som följer valen", () => {
  const { oneOf } = randomFrom(59);
  const dearer: number[] = [];
  for (let seed = 0; seed < 200; seed += 1) {
    const recipes = Array.from({ length: 12 }, (_, index) => {
      const tags: readonly RecipeTag[] = [...oneOf([["fisk"], ["vego"], ["nöt"], ["nöt", "fläsk"]] as const), ...oneOf([[], ["matlåda"]] as const)];
      return recipe(String.fromCodePoint(97 + index), [`400 g ${mainWares[index % 6] ?? ""}`, ...new Set([oneOf(wares), oneOf(wares), oneOf(wares)])], { tags });
    });
    const request = requestOf({ recipes, dinners: 4, frequencies: { ...free, nöt: oneOf([null, 1, 2]), fläsk: oneOf([null, 1]) }, portions: oneOf([2, 3.4]), lunchboxes: oneOf([0, 3, 6]), seed });
    const answer = suggest(request);
    const count = (week: readonly PlannableRecipe[], tag: RecipeTag) => week.filter(({ tags }) => tags.includes(tag)).length;
    const possible = weeksOf(recipes, 4).filter((week) => (["nöt", "fläsk"] as const).every((type) => request.frequencies[type] === null || count(week, type) === request.frequencies[type]));
    if (answer === "tooFew") {
      expect(possible).toEqual([]);
      continue;
    }
    const cheapest = Math.min(...possible.map((week) => listSum(week, request)));
    const found = listSum(recipes.filter(({ id }) => answer.week.includes(id)), request);
    expect(found).toBeGreaterThanOrEqual(cheapest);
    if (found > cheapest) dearer.push(found - cheapest);
  }
  expect(dearer.length).toBeLessThanOrEqual(4);
  // Counts about 100 000 weeks, which takes several seconds on a slow machine.
}, 20_000);

test("BR-5-C med 60 slumpade receptbanker har veckan nästan alltid flest hjärtan av alla som kostar högst 10 procent mer än den billigaste", () => {
  const { oneOf } = randomFrom(7);
  let fewer = 0;
  for (let seed = 0; seed < 60; seed += 1) {
    const recipes = Array.from({ length: 9 }, (_, index) => recipe(String.fromCodePoint(97 + index), [`400 g ${mainWares[index % 6] ?? ""}`, oneOf(wares), oneOf(wares)], { isSaved: oneOf([true, false, false]) }));
    const request = requestOf({ recipes, dinners: 3, seed });
    const weeks = weeksOf(recipes, 3).map((week) => ({ hearts: week.filter(({ isSaved }) => isSaved).length, kronor: listSum(week, request) }));
    const limit = Math.min(...weeks.map(({ kronor }) => kronor)) * 1.1;
    const most = Math.max(...weeks.filter(({ kronor }) => kronor <= limit).map(({ hearts }) => hearts));
    const week = recipes.filter(({ id }) => suggested(request).week.includes(id));
    expect(listSum(week, request)).toBeLessThanOrEqual(limit + 0.01);
    if (week.filter(({ isSaved }) => isSaved).length < most) fewer += 1;
  }
  expect(fewer).toBeLessThanOrEqual(3);
});

describe("BR-5-A byten som sänker mest", () => {
  const priced = (prices: Readonly<Record<string, number>>) => (week: readonly string[]) => week.reduce((sum, id) => sum + (prices[id] ?? 0), 0);
  const known = ["1 g salt"];
  const beef = (id: string, changes: Partial<PlannableRecipe> = {}) => recipe(id, known, { tags: ["nöt"], ...changes });

  test("kommer med det som sänker mest först, och varje recept är med en gång", () => {
    const recipes = ["dyr", "dyrast", "billig", "billigast", "okej"].map((id) => beef(id));
    const kronorFor = priced({ dyr: 100, dyrast: 150, billig: 40, billigast: 30, okej: 90 });
    expect(cheaperSwaps(requestOf({ recipes }), { week: ["dyr", "dyrast"], kronorFor })).toEqual([
      { from: "dyrast", to: "billigast", kronor: 120 },
      { from: "dyr", to: "billig", kronor: 60 },
    ]);
  });

  test("är högst tre, och inga när inget sänker", () => {
    const recipes = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => beef(`${number}`));
    const prices = { 1: 100, 2: 90, 3: 80, 4: 70, 5: 10, 6: 10, 7: 10, 8: 10 };
    expect(cheaperSwaps(requestOf({ recipes }), { week: ["1", "2", "3", "4"], kronorFor: priced(prices) }).map(({ from }) => from)).toEqual(["1", "2", "3"]);
    expect(cheaperSwaps(requestOf({ recipes }), { week: ["5", "6"], kronorFor: priced(prices) })).toEqual([]);
  });

  test("följer hur ofta och uteslutningar, och är aldrig från förra veckan eller utan pris", () => {
    const recipes = [
      beef("dyr"),
      recipe("annan mattyp", known),
      beef("två mattyper", { tags: ["nöt", "fläsk"] }),
      beef("ogillat", { ingredients: [row("1 g kummin")] }),
      beef("förra", { weeksAgo: 1 }),
      beef("okänt", { ingredients: [row("1 st drakfrukt")] }),
      beef("billig"),
    ];
    const request = requestOf({ recipes, priceLevel: "any", frequencies: { ...free, nöt: 1, fläsk: 1 }, exclusions: { allergies: [], dislikes: ["kummin"] } });
    expect(cheaperSwaps(request, { week: ["dyr"], kronorFor: priced({ dyr: 100, billig: 50 }) })).toEqual([{ from: "dyr", to: "billig", kronor: 50 }]);
  });

  test("kan vara från för två veckor sedan, så att den som är över budget inte blir utan byten", () => {
    const recipes = [beef("dyr"), beef("för två sedan", { weeksAgo: 2 })];
    expect(cheaperSwaps(requestOf({ recipes }), { week: ["dyr"], kronorFor: priced({ dyr: 100, "för två sedan": 50 }) })).toEqual([{ from: "dyr", to: "för två sedan", kronor: 50 }]);
  });

  test("får byta mattyp när den är fri, och bort från en som hushållet inte vill ha", () => {
    const recipes = [beef("högrevschili"), recipe("linschili", known)];
    const week = { week: ["högrevschili"], kronorFor: priced({ högrevschili: 100, linschili: 20 }) };
    const swaps = [{ from: "högrevschili", to: "linschili", kronor: 80 }];
    expect(cheaperSwaps(requestOf({ recipes }), week)).toEqual(swaps);
    expect(cheaperSwaps(requestOf({ recipes, frequencies: { ...free, nöt: 0 } }), week)).toEqual(swaps);
    expect(cheaperSwaps(requestOf({ recipes, frequencies: { ...free, nöt: 1 } }), week)).toEqual([]);
    expect(cheaperSwaps(requestOf({ recipes, frequencies: { ...free, vego: 1 } }), week)).toEqual([]);
  });

  test("BR-1-D får byta bort en rätt utöver minst, men aldrig så att det blir för få", () => {
    const recipes = [beef("högrevschili"), beef("köttgryta"), recipe("linschili", known)];
    const swapsWith = (nöt: 1 | 2) => cheaperSwaps(requestOf({ recipes, frequencies: { ...free, nöt, atLeast: ["nöt"] } }), { week: ["högrevschili", "köttgryta"], kronorFor: priced({ högrevschili: 100, köttgryta: 90, linschili: 20 }) });
    expect(swapsWith(1)).toEqual([{ from: "högrevschili", to: "linschili", kronor: 80 }]);
    expect(swapsWith(2)).toEqual([]);
  });

  test("BR-1-D den billigaste veckan har inte fler av en mattyp än minst när något annat är billigare", () => {
    const recipes = [...[1, 2, 3].map((number) => beef(`nöt ${number}`)), ...[1, 2, 3].map((number) => recipe(`lins ${number}`, known))];
    const answer = suggest(requestOf({ recipes, dinners: 3, priceLevel: "cheapest", frequencies: { ...free, nöt: 1, atLeast: ["nöt"] } }));
    expect(answer === "tooFew" ? [] : answer.week.filter((id) => id.startsWith("nöt"))).toHaveLength(1);
  });
});
