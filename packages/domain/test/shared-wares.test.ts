import { describe, expect, test } from "vitest";
import { cheaperSwaps, costOf, countedTypes, estimatedWares, type Frequencies, forPortions, freshWares, type PlannableRecipe, type RecipeTag, replacementFor, shopGroups, type ShoppingRow, shoppingList, suggest, type SuggestionRequest, typeCounts, unitNames, usedUp } from "../src/index.ts";

/** "600 g potatis", or only "salt". */
function row(original: string) {
  const [, amount, word, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { status: "clear" as const, original, item, amount: amount ? Number(amount) : null, unit: unitNames.find((unit) => unit === word) ?? null };
}
/** For two portions. */
const recipe = (id: string, rows: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe =>
  ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: rows.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const styles = { snabb: false, enkel: true, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest =>
  ({ recipes: [], dinners: 2, frequencies: free, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
/** In the week, where nobody has chosen any lunch boxes. */
const chosen = (...ids: string[]) => ids.map((id) => ({ id, isSuitable: false }));
const seeds = Array.from({ length: 30 }, (_, seed) => seed);
/** It has the chosen style, so it always comes first. */
const first = (...rows: string[]) => recipe("först", rows, { tags: ["vego", "enkel"] });
/** Which one comes after the first, for every seed. */
const second = (recipes: readonly PlannableRecipe[], changes: Partial<SuggestionRequest> = {}) => [...new Set(seeds.map((seed) => suggested({ ...changes, recipes, seed }).week[1]))].toSorted();

describe("SYN-5-A öppnade färskvaror", () => {
  test("mellan recept som passar lika bra väljs det som använder upp mest", () => {
    // A package is 2 dl.
    const recipes = [first("1 dl crème fraiche"), recipe("allt", ["1 dl crème fraiche"]), recipe("hälften", ["0.5 dl crème fraiche"]), recipe("inget", ["2 dl ris"]), recipe("annat", ["1 dl gräddfil"])];
    expect(second(recipes)).toEqual(["allt"]);
    expect(second(recipes.filter(({ id }) => id !== "allt"))).toEqual(["hälften"]);
  });

  test("det som håller sig påverkar inte valet", () => {
    expect(second([first("2 dl ris", "1 msk curry"), recipe("samma", ["2 dl ris", "1 msk curry"]), recipe("annat", ["200 g pasta"])])).toEqual(["annat", "samma"]);
  });

  test("hela förpackningar lämnar inget över", () => {
    expect(second([first("4 dl crème fraiche"), recipe("samma", ["1 dl crème fraiche"]), recipe("annat", ["2 dl ris"])])).toEqual(["annat", "samma"]);
  });

  test.each([["okänt mått", "3 st crème fraiche"], ["ingen mängd", "crème fraiche"], ["ingen förpackning", "100 g drakfrukt"]])("en mängd som inte går säkert att räkna om påverkar inte valet: %s", (_name, unsure) => {
    expect(second([first("1 dl crème fraiche", "50 g drakfrukt"), recipe("osäkert", [unsure]), recipe("annat", ["2 dl ris"])])).toEqual(["annat", "osäkert"]);
    expect(second([first(unsure), recipe("samma", ["1 dl crème fraiche"]), recipe("annat", ["2 dl ris"])])).toEqual(["annat", "samma"]);
  });

  test("en mängd som bara delvis är känd räknas inte", () => {
    expect(second([first("1 dl crème fraiche"), recipe("delvis", ["1 dl crème fraiche", "crème fraiche"]), recipe("annat", ["2 dl ris"])])).toEqual(["annat", "delvis"]);
  });

  test("BR-3-B räknar med matlådorna, som sprids på båda rätterna", () => {
    // A lunch box each gives the first dish 1.5 dl, and two each 2 dl, so nothing is left. All four in the first dish would leave 1 dl.
    const recipes = [first("1 dl crème fraiche"), recipe("samma", ["1 dl crème fraiche"]), recipe("annat", ["2 dl ris"])];
    expect(second(recipes, { lunchboxes: 2 })).toEqual(["samma"]);
    expect(second(recipes, { lunchboxes: 4 })).toEqual(["annat", "samma"]);
  });

  test("BR-3-B räknar med de matlådor som någon har valt i veckan, och med veckans ordning", () => {
    const recipes = [recipe("a", ["1 dl crème fraiche"]), recipe("b", ["1 dl gräddfil"]), recipe("mer crème", ["1 dl crème fraiche"]), recipe("mer gräddfil", ["1 dl gräddfil"])];
    const firstOther = (changes: Partial<SuggestionRequest>) => [...new Set(seeds.map((seed) => replacementFor(requestOf({ recipes, seed, ...changes }), { recipeId: "bort", isInWeek: false, taken: ["a", "b"] })))];
    const answers = [
      // The one with two lunch boxes uses its whole package.
      { lunchboxes: 2, inWeek: [{ id: "a", isSuitable: false, chosen: 2 }, { id: "b", isSuitable: false, chosen: 0 }] },
      { lunchboxes: 2, inWeek: [{ id: "a", isSuitable: false, chosen: 0 }, { id: "b", isSuitable: false, chosen: 2 }] },
      // The only one goes to the first in the week, which then has less left.
      { lunchboxes: 1, inWeek: chosen("a", "b") },
      { lunchboxes: 1, inWeek: chosen("b", "a") },
    ].map(firstOther);
    expect(answers).toEqual([["mer gräddfil"], ["mer crème"], ["mer gräddfil"], ["mer crème"]]);
  });

  test("förslagen att byta till använder det som veckan öppnar", () => {
    const others = Array.from({ length: 20 }, (_, index) => recipe(`annat ${index}`, ["2 dl ris"]));
    for (const seed of seeds) expect(suggested({ recipes: [first("1 dl crème fraiche"), ...others, recipe("samma", ["1 dl crème fraiche"])], dinners: 1, seed }).others[0]).toBe("samma");
  });

  test("ett recept som redan ligger i veckan räknas", () => {
    const recipes = [recipe("ligger där", ["1 dl crème fraiche"]), recipe("samma", ["1 dl crème fraiche"]), recipe("annat 1", ["2 dl ris"]), recipe("annat 2", ["2 dl ris"])];
    for (const seed of seeds) {
      const { week } = suggested({ recipes, seed, inWeek: chosen("ligger där"), dinners: 1 });
      expect(["ligger där", "samma"]).toContain(week[0]);
    }
  });

  test("är något valt till veckan räknas bara det, och bara en gång", () => {
    const recipes = [first("400 g laxfilé"), recipe("vald", ["1 dl crème fraiche"]), recipe("till det valda", ["1 dl crème fraiche"]), recipe("till det föreslagna", ["100 g laxfilé"]), recipe("annat", ["2 dl ris"])];
    for (const seed of seeds) {
      const { others } = suggested({ recipes, seed, inWeek: chosen("vald"), dinners: 1 });
      expect(others[0]).toBe("till det valda");
      expect(suggested({ recipes: recipes.slice(1), seed, inWeek: chosen("vald"), dinners: 1 }).week).toEqual(["till det valda"]);
    }
  });

  test("av två som använder upp lika mycket väljs den som lämnar minst av samma vara", () => {
    expect(second([first("1 dl crème fraiche"), recipe("öppnar en till", ["2 dl crème fraiche"]), recipe("jämnt", ["1 dl crème fraiche"])])).toEqual(["jämnt"]);
  });

  test("så billigt som möjligt: en mängd som bara delvis är känd räknas inte", () => {
    const recipes = [recipe("först", ["1 dl crème fraiche"], { tags: ["fisk"] }), recipe("delvis", ["1 dl crème fraiche", "crème fraiche"]), recipe("säkert", ["0.5 dl crème fraiche"])];
    for (const seed of seeds) expect(suggested({ recipes, frequencies: { ...free, fisk: 1 }, priceLevel: "cheapest", seed }).week).toContain("säkert");
  });

  test("vald stil och hjärtats plats går före", () => {
    const recipes = [first("1 dl crème fraiche"), recipe("samma", ["1 dl crème fraiche"]), recipe("annat", ["2 dl ris"])];
    expect(second([...recipes, recipe("stil", ["2 dl ris"], { tags: ["vego", "enkel"] })]).filter((id) => id === "samma")).toEqual([]);
    expect(second([...recipes, recipe("hjärta", ["2 dl ris"], { isSaved: true })])).toEqual(["hjärta"]);
  });

  test("så billigt som möjligt: mellan lika billiga veckor väljs den som lämnar minst över", () => {
    // Both weeks cost one package of 15 kr.
    const recipes = [recipe("först", ["1 dl crème fraiche"], { tags: ["fisk"] }), recipe("allt", ["1 dl crème fraiche"]), recipe("hälften", ["0.5 dl crème fraiche"])];
    for (const seed of seeds) expect(suggested({ recipes, frequencies: { ...free, fisk: 1 }, priceLevel: "cheapest", seed }).week).toContain("allt");
    const same = [recipe("a", ["250 g pasta"]), recipe("b", ["2.5 dl matlagningsgrädde"]), recipe("c", ["1 dl crème fraiche"])];
    for (const seed of seeds) expect(suggested({ recipes: same, dinners: 1, priceLevel: "cheapest", seed, styles: { ...styles, enkel: false } }).week).not.toEqual(["c"]);
  });

  test("Byt tar samma hänsyn", () => {
    const recipes = [recipe("kvar", ["1 dl crème fraiche"]), recipe("bort", ["1 dl gräddfil"]), recipe("samma", ["1 dl crème fraiche"]), recipe("som det bortbytta", ["2 dl gräddfil"]), recipe("annat", ["2 dl ris"])];
    for (const seed of seeds) {
      const request = requestOf({ recipes, seed, inWeek: chosen("kvar", "bort") });
      for (const isInWeek of [true, false]) expect(replacementFor(request, { recipeId: "bort", isInWeek, taken: ["kvar"] })).toBe("samma");
    }
  });
});

describe("SYN-5-B veckan blir inte enformig", () => {
  const some = (count: number, name: string, tag: RecipeTag, changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${name} ${index}`, [`500 g ${name}`, "800 g potatis"], { tags: [tag], ...changes }));
  const countOf = (ids: readonly string[], name: string) => ids.filter((id) => id.startsWith(name)).length;
  const levels = [{ priceLevel: "any" }, { priceLevel: "budget" }, { priceLevel: "cheapest" }] as const;

  test.each(levels)("högst två middagar har samma huvudråvara: %j", (level) => {
    const recipes = [...some(9, "nötfärs", "nöt", { isSaved: true }), ...some(2, "laxfilé", "fisk"), ...some(2, "torskfilé", "fisk"), ...some(1, "röda linser", "vego")];
    for (const seed of seeds.slice(0, 5)) expect(countOf(suggested({ ...level, recipes, dinners: 7, seed }).week, "nötfärs")).toBe(2);
  });

  test("kyckling är samma huvudråvara vilken del det än är", () => {
    const recipes = [...some(2, "kycklingfilé", "kyckling"), ...some(2, "kycklingklubbor", "kyckling"), ...some(2, "kycklinglårfilé", "kyckling"), ...some(2, "laxfilé", "fisk")];
    for (const seed of seeds) expect(countOf(suggested({ recipes, dinners: 4, seed }).week, "kyckling")).toBe(2);
  });

  test("ris, pasta och potatis är tillbehör, och en okänd råvara säger inget om vad rätten är", () => {
    for (const rows of [["4 dl ris"], ["400 g pasta"], ["800 g potatis"], ["600 g röding", "300 g morötter"]]) {
      const recipes = [...Array.from({ length: 4 }, (_, index) => recipe(`samma ${index}`, rows)), ...some(4, "laxfilé", "fisk", { isReserve: true })];
      expect(countOf(suggested({ recipes, dinners: 4 }).week, "samma")).toBe(4);
    }
    const carrots = [...Array.from({ length: 4 }, (_, index) => recipe(`samma ${index}`, ["2 dl ris", "600 g morötter"])), ...some(4, "laxfilé", "fisk")];
    expect(countOf(suggested({ recipes: carrots, dinners: 4 }).week, "samma")).toBe(2);
  });

  test.each(levels)("hur ofta kan kräva fler, och finns inget annat blir det ändå en vecka: %j", (level) => {
    const recipes = [...some(4, "kycklingfilé", "kyckling"), ...some(4, "laxfilé", "fisk")];
    expect(countOf(suggested({ ...level, recipes, dinners: 4, frequencies: { ...free, kyckling: 3 } }).week, "kycklingfilé")).toBe(3);
    expect(suggested({ ...level, recipes: some(5, "laxfilé", "fisk"), dinners: 5 }).week).toHaveLength(5);
  });

  test("hellre ett recept ur reserven eller från förra veckan än en tredje med samma", () => {
    for (const last of [{ isReserve: true }, { weeksAgo: 1 }] as const) {
      const recipes = [...some(5, "nötfärs", "nöt"), ...some(1, "laxfilé", "fisk", last)];
      expect(countOf(suggested({ recipes, dinners: 3 }).week, "laxfilé")).toBe(1);
    }
  });

  test("Byt ger inte en tredje med samma huvudråvara när det finns andra", () => {
    const recipes = [...some(5, "laxfilé", "fisk"), ...some(1, "räkor", "fisk"), ...some(1, "torskfilé", "fisk", { isReserve: true })];
    const swap = { recipeId: "räkor 0", isInWeek: true };
    for (const seed of seeds) {
      const request = requestOf({ recipes, seed, inWeek: chosen("laxfilé 0", "laxfilé 1", "räkor 0") });
      expect(replacementFor(request, { ...swap, taken: ["laxfilé 0", "laxfilé 1"] })).toBe("torskfilé 0");
      expect(replacementFor(request, { ...swap, taken: ["laxfilé 0", "laxfilé 1", "torskfilé 0"] })).toMatch(/^laxfilé/);
    }
  });

  test("ett billigare byte ger inte heller en tredje", () => {
    const recipes = [...some(3, "laxfilé", "fisk"), ...some(1, "torskfilé", "fisk")];
    const kronorFor = (week: readonly string[]) => 60 * week.length + 40 * countOf(week, "torskfilé") - 10 * countOf(week, "laxfilé 2");
    const swaps = cheaperSwaps(requestOf({ recipes }), { week: ["laxfilé 0", "laxfilé 1", "torskfilé 0"], kronorFor });
    expect(swaps).toEqual([{ from: "laxfilé 0", to: "laxfilé 2", kronor: 10 }]);
  });
});

test("SYN-5-C säger vilka varor receptet använder resten av", () => {
  const dish = (portions: number, ...rows: string[]) => ({ recipe: recipe("rätt", rows), portions });
  const week = [dish(2, "1 dl crème fraiche", "2 st röd paprika", "2 dl ris", "200 g keso")];
  expect(usedUp(dish(2, "1 dl crème fraiche", "1 st röd paprika", "2 dl ris"), week)).toEqual(["crème fraiche"]);
  // Another package is opened too, but the old one is empty.
  expect(usedUp(dish(4, "1 dl crème fraiche", "150 g keso"), week)).toEqual(["crème fraiche", "keso"]);
  expect(usedUp(dish(1, "1 dl crème fraiche"), week)).toEqual([]);
  expect(usedUp(dish(2, "1 dl crème fraiche"), [])).toEqual([]);
});

test("SYN-5-A varje färsk vara finns i varulistan och har en förpackning", () => {
  for (const [name, definite] of freshWares) {
    const [item] = shoppingList([{ item: name, amount: null, unit: null }]);
    expect(item).toMatchObject({ name });
    expect(shopGroups.filter((group) => group !== "other")).toContain(item?.group);
    expect(estimatedWares).toContain(name);
    expect(definite).toMatch(/^\p{L}[\p{L} ]+$/u);
  }
  expect(freshWares.has("ris") || freshWares.has("curry")).toBe(false);
});

/** The same numbers every time, so that a failure can be repeated. */
function randomFrom(start: number) {
  let state = start;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  return { below, oneOf: <T>(all: readonly T[]) => all[below(all.length)] as T };
}
const weeksOf = (recipes: readonly PlannableRecipe[], count: number): PlannableRecipe[][] =>
  count === 0 ? [[]] : recipes.flatMap((each, index) => weeksOf(recipes.slice(index + 1), count - 1).map((week) => [each, ...week]));

const mains = ["laxfilé", "torskfilé", "nötfärs", "kycklingfilé", "halloumi"] as const;
const mainOf = ({ ingredients }: PlannableRecipe) => ingredients[0]?.original;
/** The first number matters the most: dinners beyond two with the same main ware, then the latest weeks', then the reserve. */
const badness = (week: readonly PlannableRecipe[]) =>
  mains.reduce((sum, main) => sum + Math.max(0, week.filter((each) => mainOf(each) === `300 g ${main}`).length - 2), 0) * 1_000_000 + week.reduce((sum, { weeksAgo }) => sum + (weeksAgo ? 10 ** (5 - weeksAgo) : 0), 0) + week.filter(({ isReserve }) => isReserve).length;

test("SYN-5-B, V-SYN-5 med 1 000 slumpade val följs hur ofta och uteslutningar, och veckan är så lite enformig som de tillåter", () => {
  const { below, oneOf } = randomFrom(70);
  let required = 0;
  for (let seed = 0; seed < 1000; seed += 1) {
    const variety = 1 + below(4);
    const recipes = Array.from({ length: 5 + below(6) }, (_, index) =>
      recipe(`${index}`, [`300 g ${mains[below(variety)] ?? ""}`, oneOf(["1 dl crème fraiche", "1 st gurka", "2 dl ris"]), oneOf(["1 dl gräddfil", "10 g jordnötter", "10 g kummin", "1 g salt"])], {
        tags: [...oneOf([["fisk"], ["vego"], ["nöt"], ["nöt", "fläsk"]] as const), ...oneOf([[], ["enkel"]] as const)], isReserve: below(3) === 0, isSaved: below(4) === 0, weeksAgo: oneOf([1, 2, 3, 4, ...Array<undefined>(12).fill(undefined)] as const),
      }));
    const frequencies = Object.fromEntries(countedTypes.map((type) => [type, oneOf([0, 1, 2, 3, null, null, null, null])])) as unknown as Frequencies;
    const request = requestOf({ recipes, dinners: 1 + below(5), frequencies, seed, priceLevel: below(2) === 0 ? "cheapest" : "any", exclusions: { allergies: oneOf([[], ["jordnötter"]] as const), dislikes: oneOf([[], ["kummin"]]) } });
    const excluded: readonly string[] = [...request.exclusions.allergies, ...request.exclusions.dislikes];
    const allowed = recipes.filter(({ ingredients }) => !ingredients.some(({ original }) => excluded.some((name) => original.endsWith(name))));
    const possible = weeksOf(allowed, request.dinners).filter((week) => typeCounts(week, frequencies).every(({ count, wanted }) => count === wanted));
    const answer = suggest(request);
    expect(suggest(request)).toEqual(answer);
    if (answer === "tooFew") {
      expect(possible).toEqual([]);
      continue;
    }
    const week = recipes.filter(({ id }) => answer.week.includes(id));
    const least = Math.min(...possible.map(badness));
    expect(possible, JSON.stringify({ request, answer })).toContainEqual(week);
    expect(badness(week), JSON.stringify({ request, answer })).toBe(least);
    required += Number(least >= 1_000_000);
    // Nothing with the chosen style is left that could take the place of one without it. With "cheapest" it can be too dear.
    if (request.priceLevel === "cheapest") continue;
    const sameNumbers = (each: PlannableRecipe) => String([mainOf(each), each.tags.filter((tag) => tag !== "enkel"), each.isReserve, each.weeksAgo]);
    const plain = new Set(week.filter(({ tags }) => !tags.includes("enkel")).map(sameNumbers));
    expect(allowed.filter((each) => each.tags.includes("enkel") && !week.includes(each) && plain.has(sameNumbers(each))), JSON.stringify({ request, answer })).toEqual([]);
  }
  expect(required).toBeGreaterThan(30);
});

/** What is left in the opened packages of these wares, in kronor. */
function leftOver(week: readonly PlannableRecipe[]): number {
  const items = shoppingList(week.flatMap((each) => forPortions(each, 2) as readonly ShoppingRow[]));
  const { toBuy, used } = costOf(items.filter(({ name }) => ["crème fraiche", "gräddfil", "gurka", "färsk dill", "matlagningsgrädde", "purjolök"].includes(name)));
  return toBuy - used;
}

test("SYN-5-A med en fast receptbank blir det mindre över av färskvarorna än utan regeln", () => {
  const fresh = ["1 dl crème fraiche", "1 dl gräddfil", "0.5 st gurka", "0.5 kruka färsk dill", "1 dl matlagningsgrädde", "0.5 st purjolök"];
  const bank = Array.from({ length: 30 }, (_, index) => recipe(`${index}`, ["2 dl ris", fresh[index % 6] ?? "", fresh[Math.floor(index / 6)] ?? ""]));
  // With one more row without an amount nothing is certain, so the same planner chooses as if the rule did not exist.
  const unseen = bank.map((each) => ({ ...each, ingredients: [...each.ingredients, ...each.ingredients.slice(1).map(({ original }) => row(original.replace(/^\S+ \S+ /u, "")))] }));
  const average = (recipes: readonly PlannableRecipe[]) =>
    seeds.map((seed) => suggested({ recipes, dinners: 5, seed }).week).reduce((sum, ids) => sum + leftOver(bank.filter(({ id }) => ids.includes(id))), 0) / seeds.length;
  expect(average(bank)).toBeLessThan(average(unseen) * 0.6);
});
