import { describe, expect, test } from "vitest";
import { type Frequencies, layOutWeek, noWishes, type PlannableRecipe, type RecipeTag, replacementFor, slowDishesIn, suggest, type SuggestionRequest, weekendDish } from "../src/index.ts";

type Ware = "pasta" | "ris" | "räkor" | "laxfilé";
const ware = (item: Ware): Pick<PlannableRecipe, "ingredients"> => ({ ingredients: [{ status: "clear", original: `500 g ${item}`, item, amount: 500, unit: "g" }] });
/** 500 g is 15 kr of pasta, 28 kr of rice, 135 kr of shrimps and 100 kr of salmon. */
const recipe = (id: string, changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 20, servings: 2, ...ware("pasta"), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const many = (count: number, name: PlannableRecipe["id"], changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${name} ${index + 1}`, changes));
const tags: readonly RecipeTag[] = ["vego", "långkok"];
const slow = (id: PlannableRecipe["id"], changes: Partial<PlannableRecipe> = {}) => recipe(`långkok ${id}`, { minutes: 180, tags, ...changes });
const isSlow = (id: string) => id.startsWith("långkok");

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const both = { ...noWishes, snabb: true, långkok: true };
/** As the app asks when both are chosen: slow food is not a wish for the other days. */
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({ recipes: [], dinners: 7, frequencies: free, styles: { ...noWishes, snabb: true }, slowDishes: 1, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
const slowIn = (ids: readonly string[]) => ids.filter(isSlow);
const seeds = [1, 2, 3, 4, 5, 6];
const quick = many(14, "snabb");
const [fri, sat, sun] = [5, 6, 7];

describe("BR-1-C snabbt och långkok ihop", () => {
  test("ger ett långkok när lördag eller söndag planeras, och annars inget", () => {
    expect([[1, 2, 3, 4, 5, 6], [7], [6], [1, 2, 3, 4, 5]].map((days) => slowDishesIn(both, days))).toEqual([1, 1, 1, 0]);
    expect([{ ...both, snabb: false }, { ...both, långkok: false }, noWishes].map((styles) => slowDishesIn(styles, [6]))).toEqual([undefined, undefined, undefined]);
  });

  test.each(["any", "budget", "cheapest"] as const)("veckan har precis ett, och ett till finns bland förslagen, med priset %s", (priceLevel) => {
    for (const seed of seeds) {
      const { week, others } = suggested({ recipes: [...quick, slow("1"), slow("2"), slow("3", { isSaved: true })], seed, priceLevel, ...(priceLevel === "budget" && { budget: 400 }) });
      expect(week).toHaveLength(7);
      expect(slowIn(week)).toHaveLength(1);
      expect(slowIn(others).length).toBeGreaterThanOrEqual(1);
      expect(week.length + others.length).toBe(12);
    }
  });

  test("veckan har inget när helgen inte planeras, om det finns något annat", () => {
    for (const seed of seeds) expect(slowIn(suggested({ recipes: [...quick, slow("1", { isSaved: true })], dinners: 5, slowDishes: 0, seed }).week)).toEqual([]);
    expect(slowIn(suggested({ recipes: [recipe("snabb"), slow("1")], dinners: 2, slowDishes: 0 }).week)).toHaveLength(1);
  });

  test("ett från startpaketet får väljas, men bara långkoket", () => {
    const starters = many(5, "start", { isReserve: true });
    for (const priceLevel of ["any", "budget"] as const) {
      const { week } = suggested({ recipes: [...quick, ...starters, slow("1", { isReserve: true })], priceLevel, ...(priceLevel === "budget" && { budget: 400 }) });
      expect(slowIn(week)).toHaveLength(1);
      expect(week.filter((id) => id.startsWith("start"))).toEqual([]);
    }
    expect(slowIn(suggested({ recipes: [...quick, slow("reserv", { isReserve: true }), slow("eget")] }).week)).toEqual(["långkok eget"]);
  });

  test.each([
    ["ni nyss åt", { weeksAgo: 4 }, {}],
    ["innehåller en allergi", { statedAllergies: ["jordnötter"] }, { exclusions: { allergies: ["jordnötter"], dislikes: [] } }],
    ["innehåller något ni inte gillar", { ...ware("laxfilé") }, { exclusions: { allergies: [], dislikes: ["laxfilé"] } }],
    ["bryter mot hur ofta", { tags: ["fisk", "långkok"] }, { frequencies: { ...free, fisk: 0 } }],
    ["inte ryms i budgeten", { ...ware("laxfilé") }, { priceLevel: "budget", budget: 110 }],
    ["gör den billigaste veckan mer än 10 procent dyrare", { ...ware("laxfilé") }, { priceLevel: "cheapest" }],
  ] as const)("uteblir när det enda är ett som %s", (_why, changes, asked) => {
    for (const seed of seeds) {
      const { week } = suggested({ recipes: [...quick, slow("1", { ...changes })], seed, ...asked });
      expect(week).toHaveLength(7);
      expect(slowIn(week)).toEqual([]);
    }
  });

  test("veckan blir inte dyrare för att slippa långkok", () => {
    // Without slow food there are only three cheap ones.
    const recipes = [...many(3, "pasta"), ...many(8, "räkor", ware("räkor")), ...["1", "2", "3", "4"].map((id) => slow(id))];
    const cheapest = (week: readonly string[]) => week.every((id) => !id.startsWith("räkor"));
    for (const seed of seeds) {
      for (const slowDishes of [0, 1] as const) {
        expect(cheapest(suggested({ recipes, seed, slowDishes, priceLevel: "cheapest" }).week)).toBe(true);
        expect(cheapest(suggested({ recipes, seed, slowDishes, priceLevel: "budget", budget: 110 }).week)).toBe(true);
      }
      // The dearer dish stays in the week too.
      for (const priceLevel of ["budget", "cheapest"] as const) expect(suggested({ recipes, seed, priceLevel, budget: 110, weekendDish: "långkok 4" }).week).toContain("långkok 4");
    }
  });

  test("den billigaste veckan räknas med alla recept, även när helgen inte planeras", () => {
    const recipes = [...many(2, "lax", ware("laxfilé")), ...["1", "2", "3"].map((id) => slow(id))];
    for (const seed of seeds) expect(suggested({ recipes, seed, dinners: 2, slowDishes: 0, priceLevel: "cheapest" }).week.every(isSlow)).toBe(true);
    // One of slow food costs the same here.
    const alike = [...many(2, "snabb"), slow("1")];
    for (const seed of seeds) expect(suggested({ recipes: alike, seed, dinners: 2, slowDishes: 0, priceLevel: "cheapest" }).week.toSorted()).toEqual(["snabb 1", "snabb 2"]);
  });

  test("den dyrare rätten ligger kvar i veckan, även när den är ett långkok och helgen inte har något", () => {
    for (const seed of seeds) expect(suggested({ recipes: [...quick, slow("1")], seed, dinners: 5, slowDishes: 0, priceLevel: "budget", budget: 400, weekendDish: "långkok 1" }).week).toContain("långkok 1");
  });

  test("ett recept som ni nyss åt kommer inte tillbaka för att slippa ett långkok till", () => {
    const recipes = [...many(1, "snabb"), ...many(3, "nyss", { weeksAgo: 1 }), slow("1"), slow("2")];
    for (const seed of seeds) expect(suggested({ recipes, seed, dinners: 3 }).week.toSorted()).toEqual(["långkok 1", "långkok 2", "snabb 1"]);
  });

  test("inget annat från startpaketet tas med för att långkoket ska rymmas", () => {
    // 253 kr without slow food, 263 kr with it, and 130 kr with it and two starters.
    const recipes = [...many(2, "räkor", ware("räkor")), recipe("ris", ware("ris")), ...many(3, "start", { isReserve: true }), slow("1", ware("laxfilé"))];
    for (const seed of seeds) expect(suggested({ recipes, seed, dinners: 3, priceLevel: "budget", budget: 258 }).week.toSorted()).toEqual(["ris", "räkor 1", "räkor 2"]);
  });

  test("ett långkok till kommer utöver de andra förslagen när det finns plats", () => {
    const { week, others } = suggested({ recipes: [...many(8, "snabb"), slow("1", { weeksAgo: 1 })] });
    expect([...week, ...others]).toHaveLength(9);
    expect(others.at(-1)).toBe("långkok 1");
  });

  test("går inte före det som ska ätas upp", () => {
    const shrimps = recipe("räkor", { ...ware("räkor") });
    expect(suggested({ recipes: [...quick, shrimps, slow("1")], dinners: 1, useUp: ["räkor"] }).week).toEqual(["räkor"]);
    expect(suggested({ recipes: [...quick, shrimps, slow("1")], dinners: 2, useUp: ["räkor"] }).week.toSorted()).toEqual(["långkok 1", "räkor"]);
  });

  test("det billigaste långkoket väljs när det är det enda som ryms", () => {
    const dear = many(4, "långkok dyrt", { minutes: 180, tags, isSaved: true, ...ware("laxfilé") });
    for (const seed of seeds) expect(slowIn(suggested({ recipes: [...quick, ...dear, slow("billigt")], seed, priceLevel: "budget", budget: 110 }).week)).toEqual(["långkok billigt"]);
  });
});

describe("BR-1-C, BR-2-C Byt med snabbt och långkok", () => {
  const recipes = [slow("från"), recipe("snabb från"), ...many(3, "snabb"), slow("annat"), recipe("seg", { minutes: 60 })];
  const swapped = (from: string, changes: Partial<SuggestionRequest> & { readonly isSlowWanted: boolean }) => {
    const { isSlowWanted, ...asked } = changes;
    return replacementFor(requestOf({ recipes, ...asked }), { recipeId: from, isInWeek: true, taken: [], isSlowWanted }) ?? "";
  };

  test("ger helgens långkok ett annat långkok, och en annan rätt något annat", () => {
    for (const priceLevel of ["any", "cheapest", "budget"] as const) {
      expect(swapped("långkok från", { priceLevel, isSlowWanted: true })).toBe("långkok annat");
      expect(isSlow(swapped("snabb från", { priceLevel, isSlowWanted: false }))).toBe(false);
    }
  });

  test("spräcker inte budgeten", () => {
    const dear = [slow("från"), recipe("snabb"), slow("dyrt", ware("laxfilé"))];
    expect(swapped("långkok från", { recipes: dear, priceLevel: "budget", budget: 50, isSlowWanted: true })).toBe("snabb");
    expect(swapped("långkok från", { recipes: dear, priceLevel: "budget", budget: 200, isSlowWanted: true })).toBe("långkok dyrt");
  });

  test("ger något när det inte går", () => {
    expect(swapped("långkok från", { recipes: [slow("från"), recipe("snabb")], isSlowWanted: true })).toBe("snabb");
    expect(swapped("snabb från", { recipes: [recipe("snabb från"), slow("annat")], isSlowWanted: false })).toBe("långkok annat");
  });
});

describe("BR-1-C, BR-5-D dagarna med snabbt och långkok", () => {
  test("ligger långkoket på lördag, även med fisk och det som ska ätas upp, och annars på söndag", () => {
    const dishes = [recipe("fisk", { tags: ["fisk"] }), slow("1")];
    expect(layOutWeek(dishes, [sat, sun], { isSlowFirst: true }).get("långkok 1")).toBe(sat);
    expect(layOutWeek(dishes, [1, sat, sun], { isSlowFirst: true, early: ["långkok 1"] }).get("långkok 1")).toBe(sat);
    expect(layOutWeek(dishes, [fri, sun], { isSlowFirst: true }).get("långkok 1")).toBe(sun);
  });

  test("är den dyrare rätten lördagens långkok, eller en annan på fredag", () => {
    const recipes = [...quick, slow("1"), slow("2"), ...many(3, "fisk", { tags: ["fisk"], isSaved: true })];
    for (const seed of seeds) {
      const request = requestOf({ recipes, seed, priceLevel: "cheapest", dinners: 2 });
      expect(isSlow(weekendDish(request, [sat, sun]) ?? "")).toBe(true);
      expect(isSlow(weekendDish(request, [fri, sun]) ?? "långkok")).toBe(false);
    }
  });
});
