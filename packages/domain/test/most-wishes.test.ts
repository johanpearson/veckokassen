import { describe, expect, test } from "vitest";
import { costIn, type Frequencies, forPortions, noWishes, type PlannableRecipe, type RecipeTag, replacementFor, type ShoppingRow, shoppingList, suggest, type SuggestionRequest, wishedStyles } from "../src/index.ts";

const grams = (item: string, amount: number): PlannableRecipe["ingredients"][number] => ({ status: "clear", original: `${amount} g ${item}`, item, amount, unit: "g" });
const recipe = (id: string, changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: [grams("smör", 150)], statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const many = (count: number, name: string, changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${name} ${index + 1}`, changes));
const tagged = (...tags: RecipeTag[]): Partial<PlannableRecipe> => ({ tags: ["vego", ...tags] });

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({ recipes: [], dinners: 1, frequencies: free, styles: { ...noWishes, snabb: true, enkel: true }, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
const kindsOf = (ids: readonly string[]) => ids.map((id) => id.split(" ")[0]);
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];

const both = { ...tagged("enkel"), minutes: 20 };
const [quick, simple] = [{ minutes: 20 }, tagged("enkel")];

describe("BR-1-C, BR-4-E recept som uppfyller flest önskemål går först", () => {
  test("i veckan och bland de extra förslagen, och inget recept utesluts", () => {
    const recipes = [...many(4, "inget"), ...many(2, "snabb", quick), ...many(2, "enkel", simple), ...many(2, "båda", both)];
    for (const seed of seeds) {
      const { week, others } = suggested({ recipes, dinners: 3, seed });
      expect(kindsOf(week).filter((kind) => kind === "båda")).toHaveLength(2);
      expect(kindsOf(week)).not.toContain("inget");
      expect(kindsOf(others).slice(3)).toEqual(["inget", "inget", "inget", "inget"]);
    }
  });

  test("och alla sju väger lika", () => {
    const meeting = { snabb: quick, enkel: simple, långkok: tagged("långkok"), matlåda: tagged("matlåda"), kalorisnål: { ingredients: [grams("ris", 100)] }, proteinrik: { ingredients: [grams("keso", 1200)] }, fiberrik: { ingredients: [grams("havregryn", 400)] } };
    const styles = { snabb: true, enkel: true, långkok: true, matlåda: true, kalorisnål: true, proteinrik: true, fiberrik: true };
    for (const style of wishedStyles) {
      const one = recipe("ett", meeting[style]);
      const two = recipe("två", style === "enkel" ? both : { ...meeting[style], tags: [...(one.tags), "enkel"] });
      // Two others, so that none of the wishes is worth more than another.
      const others = recipe("två andra", style === "långkok" || style === "matlåda" ? both : tagged("långkok", "matlåda"));
      expect(suggested({ recipes: [one, two], styles }).week, style).toEqual(["två"]);
      expect(suggested({ recipes: [one, others], styles }).week, style).toEqual(["två andra"]);
    }
  });

  test("och utan uträknad näring räknas inte önskemål om näring", () => {
    const unknown = { ...simple, ingredients: [{ ...grams("ris", 100), amount: null, unit: null }] };
    const recipes = [recipe("okänd", unknown), recipe("känd", { ...simple, ingredients: [grams("ris", 100)] })];
    for (const seed of seeds) expect(suggested({ recipes, seed, styles: { ...noWishes, enkel: true, kalorisnål: true } }).week).toEqual(["känd"]);
  });

  test("och hjärtat avgör bara mellan dem som uppfyller lika många", () => {
    const heart = { isSaved: true };
    for (const seed of seeds) {
      expect(suggested({ recipes: [recipe("hjärta", { ...simple, ...heart }), recipe("båda", both)], seed }).week).toEqual(["båda"]);
      // Every other place is for a heart.
      expect(suggested({ recipes: [...many(6, "utan", both), recipe("hjärta", { ...both, ...heart })], dinners: 2, seed }).week).toContain("hjärta");
    }
  });

  test("och det gör det även vid Byt", () => {
    const recipes = [recipe("från"), recipe("enkel", { ...simple, isSaved: true }), recipe("båda", both), recipe("inget")];
    for (const seed of seeds) for (const isInWeek of [true, false]) expect(replacementFor(requestOf({ recipes, seed }), { recipeId: "från", isInWeek, taken: ["från"] })).toBe("båda");
  });

  test("men startpaketet, det som ska ätas upp och det ni nyss åt går före, hur många önskemålen än är", () => {
    const all = { minutes: 20, ...tagged("enkel", "matlåda") };
    const styles = { ...noWishes, snabb: true, enkel: true, matlåda: true };
    for (const priceLevel of ["any", "budget"] as const) {
      const weekFor = (changes: Partial<PlannableRecipe>, asked: Partial<SuggestionRequest> = {}) => suggested({ recipes: [...many(3, "alla", { ...all, ...changes }), ...many(3, "inget", { ingredients: [grams("pasta", 100)] })], dinners: 3, styles, priceLevel, budget: priceLevel === "budget" ? 500 : undefined, ...asked }).week;
      expect(new Set(kindsOf(weekFor({ isReserve: true })))).toEqual(new Set(["inget"]));
      expect(new Set(kindsOf(weekFor({ weeksAgo: 4 })))).toEqual(new Set(["inget"]));
      expect(kindsOf(weekFor({}, { useUp: ["pasta"] }))).toContain("inget");
    }
  });
});

describe("BR-1-C, BR-5-B, BR-5-C inom prisgränserna uppfyller veckan flest önskemål sammanlagt", () => {
  const sumOf = (week: readonly PlannableRecipe[]) => costIn(shoppingList(week.flatMap((each) => forPortions(each, 2) as readonly ShoppingRow[]))).toBuy;
  const metIn = (week: readonly PlannableRecipe[]) => week.reduce((sum, { minutes, tags }) => sum + Number(minutes === 20) + Number(tags.includes("enkel")), 0);
  const pairsOf = (recipes: readonly PlannableRecipe[]) => recipes.flatMap((a, index) => recipes.slice(index + 1).map((b) => [a, b]));
  const wares = ["laxfilé", "lövbiff", "pasta", "räkor", "ris", "nötfärs", "gul lök"];
  const bank = (seed: number) => Array.from({ length: 12 }, (_, index) => {
    const ware = wares[(index * 5 + seed) % wares.length] ?? "";
    return recipe(`${index}`, { minutes: (index * seed) % 3 === 0 ? 20 : 45, tags: (index + seed) % 4 < 2 ? ["vego", "enkel"] : ["vego"], ingredients: [grams(ware, 200 + ((index * 130) % 500)), grams("ost", 100 + ((index * 70) % 300))] });
  });

  /** One can is 12 kr. */
  const corn = (id: string, changes: Partial<PlannableRecipe>) => recipe(id, { ingredients: [{ status: "clear", original: "1 burk majs", item: "majs", amount: 1, unit: "burk" }], ...changes });

  test("en budget ger hellre en rätt som uppfyller två än en som uppfyller ett", () => {
    // The week would have this one if the price did not matter, and then rather another with a heart too.
    const dear = recipe("dyr", { ...both, isSaved: true, ingredients: [grams("laxfilé", 500)] });
    for (const seed of seeds) expect(suggested({ recipes: [dear, corn("ett", { ...simple, isSaved: true }), corn("båda", both), corn("snabb", quick)], seed, priceLevel: "budget", budget: 50 }).week).toEqual(["båda"]);
  });

  test("så billigt som möjligt ger det också, i veckan, bland förslagen och vid Byt", () => {
    const recipes = [corn("från", {}), corn("ett", { ...simple, isSaved: true }), corn("båda", both), corn("inget", { isSaved: true })];
    for (const seed of seeds) {
      const request = requestOf({ recipes, seed, priceLevel: "cheapest" });
      expect(suggested(request)).toEqual({ week: ["båda"], others: ["ett", "inget", "från"] });
      for (const isInWeek of [true, false]) expect(replacementFor(request, { recipeId: "från", isInWeek, taken: [] })).toBe("båda");
    }
  });

  test.each(["budget", "cheapest"] as const)("%s", (priceLevel) => {
    let higher = 0;
    for (const seed of seeds) {
      const recipes = bank(seed);
      const pairs = pairsOf(recipes);
      const lowest = Math.min(...pairs.map(sumOf));
      const budget = lowest * 2;
      const { week } = suggested({ recipes, dinners: 2, seed, priceLevel, ...(priceLevel === "budget" && { budget }) });
      const most = priceLevel === "budget" ? budget * 0.9 : lowest * 1.1;
      const met = metIn(recipes.filter(({ id }) => week.includes(id)));
      expect(met).toBe(Math.max(...pairs.filter((pair) => sumOf(pair) <= most).map(metIn)));
      higher += Number(met > 2);
    }
    if (priceLevel === "budget") expect(higher).toBeGreaterThan(0);
  });
});
