import { describe, expect, test } from "vitest";
import { bestFirst, costIn, countedTypes, exclusionOf, type Frequencies, offersIn, type PlannableRecipe, type PriceLevel, type ProductPrice, type RecipeTag, recipeCost, replacementFor, shoppingList, type StoreWithPrices, suggest, type SuggestionRequest, typeCounts, unitNames, type WarePrice } from "../src/index.ts";

/** "600 g potatis", or only "salt". */
function row(original: string) {
  const [, amount, word, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { status: "clear" as const, original, item, amount: amount ? Number(amount) : null, unit: unitNames.find((unit) => unit === word) ?? null };
}
/** For two portions. */
const recipe = (id: string, rows: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe =>
  ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: rows.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest =>
  ({ recipes: [], dinners: 1, frequencies: free, styles: { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false }, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "budget", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return [...answer.week, ...answer.others];
}

const nothing: ProductPrice = { amount: 100, unit: "g", price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
/** Made up. For 100 g, so that a recipe with 100 g of the ware costs as much. */
const priceOf = (ware: string, facts: Partial<ProductPrice>): WarePrice => ({ ...nothing, ware, ...facts });
const campaign = (kronor: number): Partial<ProductPrice> => ({ price: kronor, offerPrice: kronor, normalPrice: 500 });
const store = (prices: Readonly<Record<string, number | Partial<ProductPrice>>>, hasCard = false): StoreWithPrices =>
  ({ hasCard, prices: Object.entries(prices).map(([ware, price]) => priceOf(ware, typeof price === "number" ? { price } : price)) });
const levels: readonly PriceLevel[] = ["budget", "cheapest"];
const seeds = Array.from({ length: 20 }, (_, seed) => seed);

describe("BR-5-C med budget eller så billigt som möjligt", () => {
  const salmon = recipe("lax", ["100 g laxfilé"]);
  const pork = recipe("fläsk", ["100 g fläskfilé"]);
  const shrimps = recipe("räkor", ["100 g räkor"]);
  const beef = recipe("nöt", ["100 g nötfärs"]);
  const recipes = [salmon, pork, shrimps, beef];

  test.each(levels)("kommer det billigaste per portion först, med kampanjpriserna inräknade: %s", (priceLevel) => {
    const request = { priceLevel, recipes, store: store({ laxfilé: campaign(40), fläskfilé: 60, räkor: 90, nötfärs: 50 }) };
    for (const seed of seeds) expect(suggested({ ...request, seed })).toEqual(["lax", "nöt", "fläsk", "räkor"]);
  });

  test.each(levels)("går hjärtmärkta först och sedan extrapris när skillnaden är högst 10 procent: %s", (priceLevel) => {
    const prices = store({ laxfilé: 100, fläskfilé: campaign(109), räkor: 110, nötfärs: 105 });
    const withHeart = [salmon, pork, { ...shrimps, isSaved: true }, beef];
    expect(suggested({ priceLevel, recipes: withHeart, store: prices, dinners: 4 })).toEqual(["räkor", "fläsk", "lax", "nöt"]);
  });

  test("går ett recept på kampanj aldrig före ett som är mer än 10 procent billigare, inte heller med hjärta", () => {
    const prices = store({ laxfilé: 100, fläskfilé: campaign(111), räkor: 112 });
    expect(suggested({ recipes: [pork, { ...shrimps, isSaved: true }, salmon], store: prices, dinners: 3 })).toEqual(["lax", "räkor", "fläsk"]);
  });

  test("jämförs med det billigaste i gruppen, så att 100, 109 och 118 kr inte blir en enda grupp", () => {
    const prices = store({ laxfilé: 100, fläskfilé: 109, räkor: 118 });
    expect(suggested({ recipes: [salmon, pork, { ...shrimps, isSaved: true }], store: prices, dinners: 3 })).toEqual(["lax", "fläsk", "räkor"]);
  });

  test("väljs den fisk som är billigast just då, även när annat är mer än 10 procent billigare", () => {
    const [cod, fish] = [recipe("torsk", ["100 g torskfilé"], { tags: ["fisk"] }), { ...salmon, tags: ["fisk"] as const }];
    const week = (prices: StoreWithPrices) => suggested({ recipes: [cod, fish, beef, pork], store: prices, dinners: 2, frequencies: { ...free, fisk: 1 } }).slice(0, 2);
    expect(week(store({ laxfilé: campaign(100), torskfilé: 120, nötfärs: 10, fläskfilé: 20 }))).toEqual(["nöt", "lax"]);
    expect(week(store({ laxfilé: 140, torskfilé: 120, nötfärs: 10, fläskfilé: 20 }))).toEqual(["nöt", "torsk"]);
  });

  test("gäller 10 procent bland dem som kan väljas, så ett hjärta avgör mellan två fiskar som kostar nästan lika mycket", () => {
    const [cod, fish] = [recipe("torsk", ["100 g torskfilé"], { tags: ["fisk"], isSaved: true }), { ...salmon, tags: ["fisk"] as const }];
    // Compared with the pork, the salmon is in its group and the cod is not.
    const prices = store({ fläskfilé: 100, laxfilé: 108, torskfilé: 115 });
    expect(suggested({ recipes: [cod, fish, pork], store: prices, frequencies: { ...free, fisk: 1 } })[0]).toBe("torsk");
  });

  test("kommer förra veckans recept sist, hur billiga de än är", () => {
    const last = { ...salmon, weeksAgo: 1, isSaved: true } as const;
    expect(suggested({ recipes: [last, pork, shrimps], store: store({ laxfilé: campaign(1), fläskfilé: 60, räkor: 90 }) })).toEqual(["fläsk", "räkor", "lax"]);
  });

  test("ger Byt det billigaste av samma mattyp", () => {
    const swap = { recipeId: "räkor", isInWeek: true, taken: [] };
    const request = requestOf({ recipes, store: store({ laxfilé: campaign(40), fläskfilé: 60, räkor: 90, nötfärs: 50 }) });
    expect(replacementFor(request, swap)).toBe("lax");
  });

  test("används de uppskattade priserna när butiken saknar pris", () => {
    const request = requestOf({ recipes: [salmon, pork, beef] });
    const inOrder = (prices?: StoreWithPrices) => request.recipes.toSorted(bestFirst({ ...request, ...(prices && { store: prices }) })).map(({ id }) => id);
    expect(inOrder(store({}))).toEqual(inOrder());
  });
});

test("BR-5-C med spelar ingen roll påverkar priset inte förslagen", () => {
  const recipes = ["laxfilé", "fläskfilé", "räkor", "nötfärs", "torskfilé"].map((ware) => recipe(ware, [`100 g ${ware}`]));
  for (const seed of seeds) {
    const request = { recipes, seed, dinners: 3, priceLevel: "any" as const };
    expect(suggested({ ...request, store: store({ laxfilé: campaign(1), fläskfilé: 900 }) })).toEqual(suggested(request));
  }
});

describe("BR-6 samma regler som på listan", () => {
  const card: Partial<ProductPrice> = { price: 100, memberPrice: 10 };
  const several: Partial<ProductPrice> = { price: 100, multiPrice: 10, multiCount: 2 };
  const plain = recipe("nöt", ["100 g nötfärs"]);
  const salmon = (grams: number) => recipe("lax", [`${grams} g laxfilé`]);

  test.each(levels)("BR-6-D kortpriset räknas bara för den som har kort: %s", (priceLevel) => {
    const request = { priceLevel, recipes: [plain, salmon(100)] };
    expect(suggested({ ...request, store: store({ nötfärs: 50, laxfilé: card }) })[0]).toBe("nöt");
    expect(suggested({ ...request, store: store({ nötfärs: 50, laxfilé: card }, true) })[0]).toBe("lax");
  });

  test.each(levels)("BR-6-E flerköp räknas bara när ni ändå behöver så många: %s", (priceLevel) => {
    const prices = store({ nötfärs: 50, laxfilé: several });
    expect(suggested({ priceLevel, recipes: [plain, salmon(100)], store: prices })[0]).toBe("nöt");
    expect(suggested({ priceLevel, recipes: [plain, salmon(200)], store: prices })[0]).toBe("lax");
    // For four portions, half as much is needed for two.
    expect(suggested({ priceLevel, recipes: [plain, { ...salmon(200), servings: 4 }], store: prices })[0]).toBe("nöt");
  });

  test("BR-6-E så billigt som möjligt räknar flerköp på hela veckan", () => {
    const [first, second] = [recipe("lax 1", ["100 g laxfilé"]), recipe("lax 2", ["100 g laxfilé"])];
    const others = [plain, recipe("fläsk", ["100 g fläskfilé"])];
    const prices = store({ laxfilé: several, nötfärs: 50, fläskfilé: 50 });
    const week = suggested({ priceLevel: "cheapest", dinners: 2, recipes: [first, second, ...others], store: prices }).slice(0, 2);
    expect(week.toSorted()).toEqual(["lax 1", "lax 2"]);
  });

  test("BR-5-B med 200 slumpade butiker kostar veckan på listan nästan aldrig mer än den billigaste av alla veckor", () => {
    const { below, oneOf } = randomFrom(82);
    // Without a price, and at most two recipes have the same, so that no week is left out for its main ware.
    const mainWares = ["sej", "gravad lax", "kassler", "köttbullar"];
    const names = ["laxfilé", "räkor", "nötfärs", "fläskfilé", "ris", "smör", "crème fraiche"];
    const listSum = (week: readonly PlannableRecipe[], prices: StoreWithPrices) => costIn(shoppingList(week.flatMap(({ ingredients }) => ingredients.filter((each) => each.status === "clear"))), prices).toBuy;
    let dearer = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const recipes = Array.from({ length: 8 }, (_, index) => recipe(`${index}`, [`900 g ${mainWares[index % 4]}`, ...[...new Set([oneOf(names), oneOf(names), oneOf(names)])].map((ware) => `${50 * (1 + below(8))} ${ware === "crème fraiche" ? "ml" : "g"} ${ware}`)]));
      const product = (ware: string) => priceOf(ware, { amount: oneOf([100, 250, 400]), unit: ware === "crème fraiche" ? "ml" : "g", price: 20 + below(40), ...oneOf([{}, { multiPrice: 15, multiCount: 2 }, { memberPrice: 9 }, { offerPrice: 12, offerLabel: "Max 1 köp" }]) });
      // Some wares have two products, and some have none.
      const prices = { hasCard: below(2) === 0, prices: names.flatMap((ware) => Array.from({ length: below(3) }, () => product(ware))) };
      const week = suggested({ priceLevel: "cheapest", dinners: 3, recipes, store: prices, seed }).slice(0, 3);
      const sums = recipes.flatMap((a, i) => recipes.slice(i + 1).flatMap((b, j) => recipes.slice(i + j + 2).map((c) => listSum([a, b, c], prices))));
      const found = listSum(recipes.filter(({ id }) => week.includes(id)), prices);
      const lowest = Math.min(...sums);
      expect(found).toBeGreaterThanOrEqual(lowest - 0.001);
      if (found > lowest + 0.001) dearer += 1;
    }
    expect(dearer).toBeLessThanOrEqual(4);
  });

  test("BR-6-B recepten säger vilka varor som har extrapris, men inte när ni inte får det", () => {
    const dish = recipe("lax", ["100 g laxfilé", "100 g räkor", "salt"]);
    const prices = store({ laxfilé: campaign(40), räkor: 90 });
    expect(offersIn(dish, { portions: 2, store: prices })).toEqual(["laxfilé"]);
    expect(offersIn(dish, { portions: 2 })).toEqual([]);
    expect(offersIn(dish, { portions: 2, store: store({ laxfilé: { ...campaign(40), offerLabel: "2 för 80 kr" } }) })).toEqual([]);
    expect(recipeCost(dish, 2, prices)).toMatchObject({ used: 130, fetched: 2 });
  });
});

/** The same numbers every time, so that a failure can be repeated. */
function randomFrom(start: number) {
  let state = start;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  return { below, oneOf: <T>(all: readonly T[]) => all[below(all.length)] as T };
}

describe("med 1 000 slumpade val", () => {
  const { below, oneOf } = randomFrom(83);
  const wares = ["laxfilé", "räkor", "nötfärs", "fläskfilé", "kycklingfilé", "röda linser", "halloumi"];
  const cases = Array.from({ length: 1000 }, (_, seed) => {
    const tags: readonly RecipeTag[] = ["fisk", "vego", "kyckling", "nöt", "fläsk"];
    const recipes = Array.from({ length: 4 + below(10) }, (_each, index) =>
      recipe(`${index}`, [`${100 * (1 + below(4))} g ${oneOf(wares)}`, `100 g ${oneOf(wares)}`, ...oneOf([[], ["1 g kummin"], ["1 g jordnötter"]])], { tags: [oneOf(tags)], isSaved: below(3) === 0, weeksAgo: oneOf([1, 2, 3, 4, ...Array<undefined>(12).fill(undefined)] as const) }));
    const price = () => oneOf([10 + below(30), campaign(10 + below(30)), { price: 40, memberPrice: 5 }, { price: 40, multiPrice: 8, multiCount: 2 }]);
    const frequencies: Frequencies = { ...free, fisk: oneOf([null, 0, 1] as const), vego: oneOf([null, 0, 1] as const) };
    return requestOf({ recipes, seed, frequencies, dinners: 1 + below(4), priceLevel: oneOf(levels), store: store(Object.fromEntries(wares.map((ware) => [ware, price()])), below(2) === 0), exclusions: { allergies: oneOf([[], ["jordnötter"]]), dislikes: oneOf([[], ["kummin"]]) } });
  });
  const answers = cases.map((request) => ({ request, answer: suggest(request) })).flatMap(({ request, answer }) => (answer === "tooFew" ? [] : [{ request, answer }]));
  const recipesOf = ({ recipes }: SuggestionRequest, ids: readonly string[]) => ids.flatMap((id) => recipes.filter((each) => each.id === id));

  test("BR-5-C hur ofta, allergier och ogillat går alltid före priset", () => {
    expect(answers.length).toBeGreaterThan(500);
    for (const { request, answer } of answers) {
      const all = recipesOf(request, [...answer.week, ...answer.others]);
      expect(all.filter((each) => exclusionOf(each, request.exclusions))).toEqual([]);
      for (const { count, wanted } of typeCounts(recipesOf(request, answer.week), request.frequencies)) expect(count).toBe(wanted);
      for (const type of countedTypes.filter((each) => request.frequencies[each] === 0)) expect(all.filter(({ tags }) => tags.includes(type))).toEqual([]);
    }
  });

  test("BR-5-C inget går före ett recept som är mer än 10 procent billigare, varken i veckan eller bland dem att byta till", () => {
    for (const { request, answer } of answers) {
      const price = (each: PlannableRecipe) => recipeCost(each, 2, request.store).used;
      for (const ids of [answer.week, answer.others]) {
        const sorted = recipesOf(request, ids).filter((each) => !each.weeksAgo && recipeCost(each, 2).withoutPrice === 0).map(price);
        sorted.forEach((kronor, index) => expect(kronor).toBeLessThanOrEqual(Math.min(...sorted.slice(index)) * 1.1 + 0.02));
      }
    }
  });

  test("BR-10-A samma slumptal och priser ger samma förslag, i vilken ordning recepten än kommer", () => {
    for (const { request, answer } of answers) expect(suggest({ ...request, recipes: request.recipes.toReversed() })).toEqual(answer);
  });
});
