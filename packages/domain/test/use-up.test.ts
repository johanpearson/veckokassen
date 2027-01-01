import { describe, expect, test } from "vitest";
import { dishesToUseUp, layOutWeek, parseIngredient, type PlannableRecipe, readWareToUseUp, replacementFor, suggest, type SuggestionRequest, usesOf } from "../src/index.ts";

function row(original: string): PlannableRecipe["ingredients"][number] {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(original);
  return { status: "clear", original, item: parsed.items.join(" eller "), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const recipe = (id: string, ingredients: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({ id, tags: ["vego"], minutes: 45, servings: 2, ingredients: ingredients.map(row), statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes });
const plain = ["500 g pasta", "1 kg gul lök", "1 burk majs", "1 burk kikärtor", "1 kg ris"].map((original, index) => recipe(`vanlig ${index}`, [original]));
const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest => ({ recipes: plain, dinners: 3, frequencies, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, useUp: ["purjolök"], ...changes });
function weekOf(changes: Partial<SuggestionRequest>): readonly string[] {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer.week;
}
/** They have the chosen style, so another dish only comes before them for what it uses up. */
const wished = { recipes: plain.map((each) => ({ ...each, tags: ["vego", "enkel"] as const })), styles: { ...styles, enkel: true } };
const seeds = Array.from({ length: 12 }, (_, seed) => seed);
const leek = (id: string, changes?: Partial<PlannableRecipe>) => recipe(id, ["1 st purjolök", "2 dl ris"], changes);
const leeksIn = (week: readonly string[]) => week.filter((id) => id.startsWith("purjo"));

describe("SYN-6-A vad som går att skriva in", () => {
  test.each([["purjo", "purjo"], ["Purjolök ", "purjolök"], ["en halv purjo", "purjo"], ["2 dl grädde", "grädde"], ["morot", "morötter"], ["2 morötter", "morötter"], ["Crème fraîche", "crème fraiche"], ["kyckling", "kyckling"], ["köttfärs", "köttfärs"]])("%s är %s", (text, name) => expect(readWareToUseUp(text)?.name).toBe(name));
  test.each(["", "fisk", "vatten", "grönsaker", "xylofon", "tandkräm", "kokt ris", "purjo och morot", "rester", "2", "purjo 070-1234567", "kyckling 19850101-1234", "lax 2026", "annas kyckling"])("appen gissar inte vad %j är", (text) => expect(readWareToUseUp(text)).toBeUndefined());
});

describe("SYN-6-C vad som använder varan", () => {
  test.each([
    ["purjo", "1 st purjolök"], ["lök", "1 st gul lök"], ["gul lök", "1 st lök"], ["grädde", "2 dl vispgrädde"], ["vispgrädde", "2 dl matlagningsgrädde"], ["kyckling", "400 g kycklingfilé"], ["dill", "1 kruka färsk dill"],
    ["babyspenat", "100 g spenat"], ["köttfärs", "400 g nötfärs"], ["smör", "50 g smör eller margarin"], ["räkor", "200 g skalade räkor"], ["squash", "1 st zucchini"], ["kyckling", "400 g kycklinglårfilé"],
  ])("%s används av %s", (ware, original) => expect(usesOf(recipe("rätt", [original]), [ware])).toEqual([ware]));
  test.each([["lök", "1 st vitlök"], ["tomater", "1 burk krossade tomater"], ["grädde", "2 dl havregrädde"], ["gul lök", "1 st rödlök"], ["koriander", "1 tsk mald koriander"], ["spenat", "300 g fryst spenat"], ["ost", "150 g fetaost"], ["potatis", "2 st sötpotatis"], ["ingefära", "1 tsk mald ingefära"], ["rosmarin", "1 tsk torkad rosmarin"], ["svamp", "20 g torkad svamp"], ["grädde", "2 dl vegansk grädde"], ["köttfärs", "400 g vegansk köttfärs"], ["mango", "1 dl mango chutney"], ["lax", "200 g rökt lax"]])("%s används inte av %s", (ware, original) =>
    expect(usesOf(recipe("rätt", [original]), [ware])).toEqual([]));
  test("en osäker rad räknas inte", () => expect(usesOf({ ingredients: [{ status: "unsure", original: "purjolök eller nåt" }] }, ["purjolök"])).toEqual([]));
});

describe("SYN-6-C när en tom vecka fylls", () => {
  test("får varan en rätt men inte fler", () => {
    for (const seed of seeds) expect(leeksIn(weekOf({ ...wished, recipes: [...wished.recipes, leek("purjo 1"), leek("purjo 2"), leek("purjo 3")], seed }))).toHaveLength(1);
  });

  test("får varje vara en rätt, och hellre en rätt till båda", () => {
    const cream = recipe("grädde", ["2 dl grädde"]);
    for (const seed of seeds) {
      expect(weekOf({ ...wished, recipes: [...wished.recipes, leek("purjo"), cream], useUp: ["purjolök", "grädde"], seed })).toEqual(expect.arrayContaining(["purjo", "grädde"]));
      const both = recipe("båda", ["2 dl grädde", "1 st purjolök"]);
      const week = weekOf({ ...wished, recipes: [...wished.recipes, leek("purjo"), cream, both], useUp: ["purjolök", "grädde"], seed });
      expect(week).toContain("båda");
      expect(week).not.toContain("purjo");
    }
  });

  test("går den före hjärtan, stil, reserv och det som ni nyss åt", () => {
    const hearts = wished.recipes.map((each) => ({ ...each, isSaved: true }));
    for (const change of [{}, { isReserve: true }, { weeksAgo: 1 as const }]) {
      const week = weekOf({ ...wished, recipes: [...hearts, leek("purjo", change)] });
      expect(week).toHaveLength(3);
      expect(week).toContain("purjo");
    }
  });

  test("går allergier, ogillat och hur ofta före", () => {
    const recipes = [...plain, leek("purjo", { tags: ["fisk"] })];
    expect(weekOf({ recipes, exclusions: { allergies: [], dislikes: ["purjolök"] } })).not.toContain("purjo");
    expect(weekOf({ recipes, frequencies: { ...frequencies, fisk: 0 } })).not.toContain("purjo");
    expect(weekOf({ recipes: [...recipes, recipe("lax", ["500 g laxfilé"], { tags: ["fisk"] })], frequencies: { ...frequencies, fisk: 1 } })).toContain("purjo");
  });

  test("går den före priset, men den billigaste rätten med varan väljs", () => {
    const recipes = [...plain, recipe("dyr", ["1 st purjolök", "1 kg högrev"]), recipe("billig", ["1 st purjolök", "2 dl ris"])];
    const week = weekOf({ recipes, priceLevel: "cheapest" });
    expect(week).toContain("billig");
    expect(week).not.toContain("dyr");
  });

  test("SYN-6-G blir den billigaste veckan högst 50 kr dyrare för att något ska ätas upp", () => {
    const dear = recipe("purjo dyr", ["1 st purjolök", "1 kg högrev"]);
    const cream = recipe("grädde", ["1 dl grädde"]);
    const cheapest = { priceLevel: "cheapest" as const };
    for (const seed of seeds) {
      expect(weekOf({ ...cheapest, recipes: [...plain, dear], seed })).not.toContain("purjo dyr");
      expect(weekOf({ ...cheapest, recipes: [...plain, leek("purjo")], seed })).toContain("purjo");
      // One of them is too dear, but not the other.
      const one = weekOf({ ...cheapest, recipes: [...plain, dear, cream], useUp: ["purjolök", "grädde"], seed });
      expect(one).toContain("grädde");
      expect(one).not.toContain("purjo dyr");
      // Each has room, but not both.
      const both = [recipe("a", ["1 st purjolök", "1 kg ris"]), recipe("b", ["1 dl grädde", "500 g pasta"])];
      expect(weekOf({ ...cheapest, recipes: [...plain, ...both], useUp: ["purjolök", "grädde"], seed }).filter((id) => id === "a" || id === "b")).toHaveLength(1);
    }
    // The leek costs as much as the dish that it takes the place of, so the week gets as much dearer as the meat costs.
    const withMeat = (price: number, changes: Partial<SuggestionRequest> = {}) => weekOf({ ...cheapest, recipes: [...plain, recipe("purjo kött", ["1 st purjolök", "500 g högrev"])], store: { hasCard: false, prices: [], householdPrices: { högrev: price } }, ...changes });
    expect(withMeat(49)).toContain("purjo kött");
    expect(withMeat(51)).not.toContain("purjo kött");
    // The dearer dish on the weekend is for free.
    expect(withMeat(200, { weekendDish: "purjo kött" })).toContain("purjo kött");
    // The one that fits, also when both are from last week, and nothing else from last week.
    const lately = { weeksAgo: 1 as const };
    const eaten = [leek("purjo", lately), recipe("grädde dyr", ["1 dl grädde", "1 kg högrev"], lately), recipe("nyss", ["1 burk majs"], lately)];
    expect(weekOf({ ...cheapest, recipes: [...plain, ...eaten], useUp: ["purjolök", "grädde"] }).filter((id) => !id.startsWith("vanlig"))).toEqual(["purjo"]);
    // Still first among those to change to.
    const answer = suggest(requestOf({ ...cheapest, recipes: [...plain, dear] }));
    expect(answer !== "tooFew" && answer.others[0]).toBe("purjo dyr");
    expect(weekOf({ recipes: [...plain, dear], priceLevel: "any" })).toContain("purjo dyr");
  });

  test("håller budgeten, hellre än att varan får en rätt", () => {
    const dear = recipe("dyr", ["1 st purjolök", "1 kg högrev"]);
    const request = { recipes: [...plain, dear], priceLevel: "budget" as const };
    expect(weekOf({ ...request, budget: 300 })).toContain("dyr");
    expect(weekOf({ ...request, budget: 100 })).not.toContain("dyr");
    // The dish and two more cost 100 % of it but not 90 %.
    expect(weekOf({ ...request, budget: 180 })).toContain("dyr");
    // One ware is too dear, but not the other.
    const both = weekOf({ recipes: [...plain, dear, recipe("grädde", ["1 dl grädde"])], priceLevel: "budget", budget: 100, useUp: ["purjolök", "grädde"] });
    expect(both).toContain("grädde");
    expect(both).not.toContain("dyr");
  });

  test("får båda varorna plats när budgeten bara räcker till den ena blir det den ena, även ur startpaketet", () => {
    const dear = [recipe("purjo", ["1 st purjolök", "1 kg högrev"]), recipe("grädde", ["2 dl grädde", "1 kg högrev"])];
    const request = { priceLevel: "budget" as const, budget: 190, useUp: ["purjolök", "grädde"] };
    for (const seed of seeds) expect(weekOf({ ...request, recipes: [...plain, ...dear], seed }).filter((id) => id === "purjo" || id === "grädde")).toHaveLength(1);
    const reserve = recipe("billig grädde", ["1 dl grädde"], { isReserve: true });
    for (const seed of seeds) expect(weekOf({ ...request, budget: 100, recipes: [...plain, ...dear.slice(0, 1), reserve], seed })).toContain("billig grädde");
  });

  test("väljs rätter som tillsammans använder flest varor", () => {
    const all = ["purjolök", "grädde", "dill", "broccoli", "selleri"];
    const most = [recipe("lockar", ["1 st purjolök", "1 dl grädde", "1 kruka dill"]), recipe("a", ["1 st purjolök", "1 dl grädde", "1 st broccoli"]), recipe("b", ["1 kruka dill", "1 st selleri"])];
    const fish = [recipe("fisk med purjo", ["1 st purjolök"], { tags: ["fisk"] }), recipe("vego med purjo", ["1 st purjolök"]), recipe("fisk med dill", ["1 kruka dill"], { tags: ["fisk"] })];
    for (const seed of seeds) {
      expect(weekOf({ recipes: [...plain, ...most], dinners: 2, useUp: all, seed }).toSorted()).toEqual(["a", "b"]);
      expect(weekOf({ recipes: [...plain, ...fish], useUp: ["purjolök", "dill"], frequencies: { ...frequencies, fisk: 1 }, seed })).toEqual(expect.arrayContaining(["vego med purjo", "fisk med dill"]));
    }
  });

  test("utan varor är veckan densamma som förut", () => {
    for (const seed of seeds) expect(weekOf({ recipes: [...plain, leek("purjo")], useUp: [], seed })).toEqual(weekOf({ recipes: [...plain, leek("purjo")], useUp: undefined, seed }));
  });
});

describe("SYN-6-D när veckan redan har rätter", () => {
  const recipes = [...plain, leek("purjo 1"), leek("purjo 2")];
  const inWeek = (...ids: string[]) => ids.map((id) => ({ id, isSuitable: false }));

  test("kommer rätten med varan först vid Byt, om ingen annan rätt använder den", () => {
    const swap = { recipeId: "vanlig 0", isInWeek: true, taken: [] };
    for (const seed of seeds) {
      expect(replacementFor(requestOf({ recipes, seed, inWeek: inWeek("vanlig 0", "vanlig 1") }), swap)).toMatch(/^purjo/u);
      expect(replacementFor(requestOf({ recipes, seed, inWeek: inWeek("vanlig 0", "purjo 1") }), { ...swap, recipeId: "purjo 1" })).toBe("purjo 2");
    }
    const usual = seeds.map((seed) => replacementFor(requestOf({ recipes, seed, inWeek: inWeek("vanlig 0", "purjo 1") }), swap));
    expect(usual.some((id) => id !== "purjo 2")).toBe(true);
  });

  test("kommer rätterna med varan först bland förslagen", () => {
    for (const seed of seeds) {
      const answer = suggest(requestOf({ recipes, seed, inWeek: inWeek("vanlig 0") }));
      expect(answer !== "tooFew" && [...answer.week, ...answer.others].slice(0, 2).toSorted()).toEqual(["purjo 1", "purjo 2"]);
    }
  });
});

test("SYN-6-D en vara som en rätt i veckan redan använder får inte en till, även med så billigt som möjligt", () => {
  const recipes = [...plain, leek("purjo 1"), recipe("purjo dyr", ["1 st purjolök", "1 kg högrev"])];
  const answer = suggest(requestOf({ recipes, dinners: 2, priceLevel: "cheapest", inWeek: [{ id: "purjo 1", isSuitable: false }] }));
  expect(answer !== "tooFew" && answer.week).not.toContain("purjo dyr");
});

describe("SYN-6-C dagarna", () => {
  const dish = (id: string, tags: PlannableRecipe["tags"] = ["vego"]) => ({ id, minutes: 45, tags });
  test("rätterna som använder varorna får de första lediga dagarna, även före fisk", () => {
    const days = layOutWeek([dish("fisk", ["fisk"]), dish("annan"), dish("purjo", ["långkok"]), dish("grädde")], [3, 4, 5, 6], { early: ["purjo", "grädde"] });
    expect(Object.fromEntries(days)).toEqual({ purjo: 3, grädde: 4, fisk: 5, annan: 6 });
  });
  test("helgens rätt ligger kvar på helgen", () => {
    expect(layOutWeek([dish("a"), dish("b"), dish("purjo")], [4, 5, 6], { weekendDish: "purjo", early: ["purjo"] }).get("purjo")).toBe(6);
  });
  test("bara en rätt för varje vara är bråttom", () => {
    expect(dishesToUseUp([leek("purjo 1"), leek("purjo 2"), recipe("grädde", ["1 dl grädde"])], ["purjolök", "grädde"])).toEqual(["purjo 1", "grädde"]);
  });
});
