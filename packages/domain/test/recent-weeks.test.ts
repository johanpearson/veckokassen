import { describe, expect, test } from "vitest";
import { estimatedWares, type Frequencies, type PlannableRecipe, type PriceLevel, replacementFor, suggest, type SuggestionRequest, type WeeksAgo } from "../src/index.ts";

const recipe = (id: string, wares: readonly string[], changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({
  id, tags: ["vego"], minutes: 45, servings: 2, statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined,
  ingredients: wares.map((item) => ({ status: "clear", original: `100 g ${item}`, item, amount: 100, unit: "g" })), ...changes,
});
const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest =>
  ({ recipes: [], dinners: 1, frequencies: free, styles: { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false }, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "budget", portions: 2, lunchboxes: 0, ...changes });
function suggested(request: SuggestionRequest) {
  const answer = suggest(request);
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}

describe.each<PriceLevel>(["budget", "cheapest"])("BR-5-C med %s", (priceLevel) => {
  // The longer ago, the more it costs, so that the price alone would give the opposite order.
  const eaten = ([1, 2, 3, 4] as const).map((weeksAgo) => recipe(`för ${weeksAgo} sedan`, Array<string>(weeksAgo).fill("nötfärs"), { weeksAgo, isSaved: true }));
  const others = [recipe("reserv", ["laxfilé", "laxfilé", "laxfilé", "laxfilé"], { isReserve: true }), recipe("nytt", ["laxfilé", "laxfilé", "laxfilé", "laxfilé", "laxfilé"])];
  const inOrder = ["nytt", "reserv", "för 4 sedan", "för 3 sedan", "för 2 sedan", "för 1 sedan"];

  test("kommer det som ni åt de senaste fyra veckorna sist, och det senaste allra sist", () => {
    for (const recipes of [[...eaten, ...others], [...others, ...eaten].toReversed()]) {
      const { week, others: rest } = suggested(requestOf({ recipes, priceLevel }));
      expect([...week, ...rest]).toEqual(inOrder);
    }
  });

  test("fylls veckan på med det som är längst sedan när de andra inte räcker", () => {
    const { week } = suggested(requestOf({ recipes: [...eaten, ...others.slice(1)], priceLevel, dinners: 3 }));
    expect(week.toSorted()).toEqual(["för 3 sedan", "för 4 sedan", "nytt"]);
  });

  test("följer Byt samma ordning", () => {
    const recipes = [recipe("i veckan", ["ris"]), ...eaten, ...others];
    const swap = (taken: readonly string[]) => replacementFor(requestOf({ recipes, priceLevel, inWeek: [{ id: "i veckan", isSuitable: false }] }), { recipeId: "i veckan", isInWeek: true, taken });
    expect(inOrder.map((_, index) => swap(inOrder.slice(0, index)))).toEqual(inOrder);
  });

  test("går hur ofta före, så den enda fisken kommer tillbaka varje vecka", () => {
    const fish = recipe("fisk", ["laxfilé"], { tags: ["fisk"], weeksAgo: 1 });
    expect(suggested(requestOf({ recipes: [fish, ...others], priceLevel, frequencies: { ...free, fisk: 1 } })).week).toEqual(["fisk"]);
  });

  test("kommer inget tillbaka inom fyra veckor när recepten räcker, med samma priser tio veckor i rad", () => {
    const tags = ["fisk", "vego", "kyckling", "nöt", "fläsk"] as const;
    const wareAt = (place: number) => estimatedWares[place % estimatedWares.length] ?? "";
    const bank = Array.from({ length: 60 }, (_, index) => recipe(`${index}`, [wareAt(index * 7), wareAt(index * 7 + 31), wareAt(index * 7 + 62)], { tags: [tags[index % 5] ?? "vego"], isSaved: index % 6 === 0 }));
    const weeks: (readonly string[])[] = [];
    for (let seed = 1; seed <= 10; seed += 1) {
      const latest = weeks.slice(-4).toReversed();
      const weeksAgo = (id: string) => ([1, 2, 3, 4] as const).find((ago: WeeksAgo) => latest[ago - 1]?.includes(id));
      const { week } = suggested(requestOf({ recipes: bank.map((each) => ({ ...each, weeksAgo: weeksAgo(each.id) })), priceLevel, dinners: 5, seed }));
      expect(week.filter((id) => latest.flat().includes(id))).toEqual([]);
      weeks.push(week);
    }
    expect(new Set(weeks.flat()).size).toBeGreaterThanOrEqual(25);
  });
});
