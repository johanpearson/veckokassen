import { describe, expect, test } from "vitest";
import { weekKronor } from "../src/week-kronor.ts";
import { costIn, parseIngredient, type PlannableRecipe, readWareToUseUp, shoppingList, suggest, type SuggestionRequest, toUseUp, usesMoreOf, wareToUseUp, withoutStock, writtenToUseUp } from "../src/index.ts";

function row(original: string): PlannableRecipe["ingredients"][number] & { readonly status: "clear" } {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(original);
  return { status: "clear", original, item: parsed.items.join(" eller "), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
/** What is left to buy of the rows, with what the household has written under Behöver ätas upp. */
const toBuy = (rows: readonly string[], written: readonly string[]) =>
  withoutStock(shoppingList(rows.map(row)), written.map(wareToUseUp)).items.map(({ name, quantities, hasUnmeasured, isPartlyAtHome = false }) => ({ name, quantities: quantities.map(({ amount, unit }) => `${amount} ${unit}`), hasUnmeasured, isPartlyAtHome }));
const cream = { name: "grädde", hasUnmeasured: false, isPartlyAtHome: false };

describe("SYN-6-E mängden", () => {
  test.each([["2 dl grädde", "2 dl grädde"], ["grädde 2,5 dl", "2.5 dl grädde"], ["en halv purjo", "0.5 st purjo"], ["2 morötter", "2 st morötter"], ["grädde, 2dl", "2 dl grädde"], ["grädde", "grädde"], ["2-3 dl grädde", "grädde"], ["1 burk (200 g) krossade tomater", "krossade tomater"]])("%s sparas som %s", (text, saved) => {
    const ware = readWareToUseUp(text);
    expect(ware && writtenToUseUp(ware)).toBe(saved);
    expect(ware && wareToUseUp(saved)).toEqual(ware);
  });
});

describe("SYN-6-E det som dras av från listan", () => {
  test("är mängden, även i en annan enhet av samma slag", () => {
    expect(toBuy(["5 dl grädde"], ["2 dl grädde"])).toEqual([{ ...cream, quantities: ["3 dl"] }]);
    expect(toBuy(["3 dl grädde", "2 dl grädde"], ["0.2 l grädde"])).toEqual([{ ...cream, quantities: ["3 dl"] }]);
  });
  test("är en hel burk, även när ett annat recept anger gram", () => {
    expect(toBuy(["1 burk krossade tomater", "800 g krossade tomater"], ["1 burk krossade tomater"]).map(({ quantities }) => quantities)).toEqual([["800 g"]]);
    expect(toBuy(["800 g krossade tomater"], ["1 burk krossade tomater"]).map(({ quantities }) => quantities)).toEqual([["400 g"]]);
  });
  test("är allt, och då står varan inte på listan", () => {
    expect(toBuy(["2 dl grädde", "200 g ris"], ["2 dl grädde"]).map(({ name }) => name)).toEqual(["ris"]);
    // 0.1 + 0.2 is a little more than 0.3.
    expect(toBuy(["0,1 dl grädde", "0,2 dl grädde"], ["0.3 dl grädde"])).toEqual([]);
  });
  test("är allt som en tredjedel räcker till", () => {
    const third = readWareToUseUp("1/3 l mjölk");
    expect(third && toBuy(["1 dl mjölk", "2,33 dl mjölk"], [writtenToUseUp(third)])).toEqual([]);
  });
  test("är bara det som går att räkna om, och resten är märkt", () => {
    expect(toBuy(["500 g smör", "1 paket smör"], ["500 g smör"])).toEqual([{ name: "smör", quantities: ["1 förpackning"], hasUnmeasured: false, isPartlyAtHome: true }]);
  });
  test("är inget när mängden inte går att räkna om", () => {
    expect(toBuy(["2 dl grädde"], ["1 kruka grädde"])).toEqual([{ ...cream, quantities: ["2 dl"], isPartlyAtHome: true }]);
  });
  test("är inget utan mängd, men varan är märkt", () => {
    expect(toBuy(["2 dl grädde", "200 g ris"], ["grädde"])).toEqual(expect.arrayContaining([{ ...cream, quantities: ["2 dl"], isPartlyAtHome: true }, { name: "ris", quantities: ["200 g"], hasUnmeasured: false, isPartlyAtHome: false }]));
  });
  test("är inte det som ett recept behöver utan att säga hur mycket", () => {
    expect(toBuy(["2 dl grädde", "grädde till servering"], ["3 dl grädde"])).toEqual([{ ...cream, quantities: [], hasUnmeasured: true, isPartlyAtHome: true }]);
  });
  test("räknas en gång när varan har två namn på listan", () => {
    const [first, ...others] = toBuy(["2 dl vispgrädde", "2 dl matlagningsgrädde"], ["3 dl grädde"]);
    expect([first?.quantities, others]).toEqual([["1 dl"], []]);
  });
  test("räknas om till hela förpackningar i priset", () => {
    const priceOf = (rows: readonly string[], written: readonly string[]) => costIn(withoutStock(shoppingList(rows.map(row)), written.map(wareToUseUp)).items).toBuy;
    const [one, two] = [priceOf(["700 g smör"], ["200 g smör"]), priceOf(["700 g smör"], [])];
    expect([one, two]).toEqual([priceOf(["500 g smör"], []), priceOf(["1 kg smör"], [])]);
    expect(two).toBeGreaterThan(one);
    expect(priceOf(["200 g smör"], ["200 g smör"])).toBe(0);
    expect(priceOf(["200 g smör"], ["smör"])).toBe(one);
  });
});

const recipe = (id: string, ingredients: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: ingredients.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const plain = ["500 g pasta", "1 kg gul lök", "1 burk majs", "1 burk kikärtor", "1 kg ris"].map((original, index) => recipe(`vanlig ${index}`, [original], { isSaved: true }));
const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const seeds = Array.from({ length: 12 }, (_, seed) => seed);
function weekWith({ written, ...changes }: Partial<SuggestionRequest> & { readonly written: readonly string[] }): readonly string[] {
  const answer = suggest({ recipes: plain, dinners: 3, frequencies, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...toUseUp(written), ...changes });
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer.week;
}

describe("SYN-6-E när en tom vecka fylls", () => {
  const recipes = [...plain, ...[1, 2, 3].map((index) => recipe(`grädde ${index}`, ["2 dl grädde"]))];
  const creamIn = (written: string, changes: Partial<SuggestionRequest> = {}) => weekWith({ recipes, written: [written], ...changes }).filter((id) => id.startsWith("grädde")).length;
  const wished = { recipes: recipes.map((each) => (each.isSaved ? { ...each, tags: ["vego", "enkel"] as const } : each)), styles: { ...styles, enkel: true } };

  test("får varan fler rätter bara om mängden räcker till dem", () => {
    for (const seed of seeds) {
      expect(creamIn("4 dl grädde", { ...wished, seed })).toBe(2);
      expect(creamIn("3 dl grädde", { ...wished, seed })).toBe(1);
      expect(creamIn("grädde", { ...wished, seed })).toBe(1);
      // More portions need more of it.
      expect(creamIn("4 dl grädde", { ...wished, seed, portions: 4 })).toBe(1);
      // The lunch boxes too.
      expect(creamIn("4 dl grädde", { ...wished, seed, lunchboxes: 2 })).toBe(1);
      expect(creamIn("6 dl grädde", { ...wished, seed, lunchboxes: 2 })).toBeGreaterThan(1);
    }
  });

  test("räknas det som finns hemma inte in i budgeten", () => {
    const dear = recipe("dyr", ["500 g smör"]);
    const [without, all] = ["smör", "500 g smör"].map((written) => weekWith({ recipes: [...plain, dear], written: [written], priceLevel: "budget", budget: 65 }));
    expect(all).toContain("dyr");
    expect(without).not.toContain("dyr");
  });

  test("räknas det inte in med så billigt som möjligt", () => {
    const [dear, cheap] = [recipe("mycket", ["500 g smör"]), recipe("lite", ["50 g smör", "1 burk majs"])];
    const bank = [...plain, dear, cheap];
    expect(weekWith({ recipes: bank, written: ["500 g smör"], priceLevel: "cheapest" })).toContain("mycket");
  });
});

test("SYN-6-E planeraren räknar som listan, även när flera varor delar på det som finns hemma", () => {
  const rows = ["2 dl grädde", "1 dl vispgrädde", "3 dl matlagningsgrädde", "300 g smör", "2 msk smör", "1 förpackning smör", "1 st gul lök", "2 st lök", "200 g lök", "3 st morötter", "400 g morötter", "1 burk krossade tomater", "400 g krossade tomater", "2 st paprika", "1 st röd paprika"].map(row);
  const stock = ["4 dl vispgrädde", "250 g smör", "150 g lök", "300 g morötter", "1 burk krossade tomater", "1 st paprika"].map(wareToUseUp);
  for (let start = 0; start < 200; start += 1) {
    const week = [0, 1, 2].map((dish) => ({ ...recipe(`${dish}`, []), ingredients: [0, 1, 2].flatMap((place) => rows[(start * (dish + 3) + place * (start + 5)) % rows.length] ?? []) }));
    const list = withoutStock(shoppingList(week.flatMap(({ ingredients }) => ingredients)), stock).items;
    expect(weekKronor(week, { portions: 2, lunchboxes: 0, stock })(week).kronor).toBeCloseTo(costIn(list).toBuy);
  }
});

test("SYN-6-E en rätt till räknas bara när mängden räcker efter de andra", () => {
  const [a, b, c] = [recipe("a", ["2 dl grädde"]), recipe("b", ["2 dl grädde"]), recipe("c", ["1 dl grädde"])];
  const count = usesMoreOf({ ...toUseUp(["3 dl grädde"]), portions: 2, lunchboxes: 0 });
  expect([count([])(a), count([a])(b), count([a])(c), count([a, c])(c)]).toEqual([1, 0, 1, 0]);
});
