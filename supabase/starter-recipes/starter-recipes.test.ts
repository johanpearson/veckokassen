import { readdirSync, readFileSync } from "node:fs";
import { type Allergy, exclusionOf, foodTypes, hasFoodType, isQuick, purchaseOf, shoppingList, suggestedTags } from "@veckokassen/domain";
import { describe, expect, test } from "vitest";
import { migrationFor } from "./migration-for.ts";
import { readRecipe } from "./read-recipe.ts";
import { starterRecipes } from "./starter-recipes.ts";

const text = `7. Ris med smör
20 min, 2 portioner: vego, enkel

- 2 dl ris
- salt

1. Koka riset.
2. Smaka av.
`;

test("BR-11-A ett recept läses med nummer, tid, portioner, taggar, ingredienser och steg", () => {
  expect(readRecipe(text)).toEqual({
    id: "00000000-0000-4000-8000-000000000007",
    title: "Ris med smör",
    minutes: 20,
    servings: 2,
    tags: ["vego", "enkel"],
    own_steps: "1. Koka riset.\n2. Smaka av.",
    ingredients: [
      { original: "2 dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" },
      { original: "salt", status: "clear", item: "salt", amount: null, unit: null },
    ],
  });
});

test.each([
  ["en osäker ingrediens", text.replace("2 dl ris", "en rejäl näve ris"), "en rejäl näve ris"],
  ["en ingrediens utan mängd", text.replace("2 dl ris", "ris"), "ris"],
  ["okänd tagg", text.replace("enkel", "enkelt"), "enkelt"],
  ["ingen tid", text.replace("20 min, ", ""), "Ris med smör"],
  ["inga steg", text.replace(/1\. Koka[^]*/, ""), "Ris med smör"],
  ["fel nummer på ett steg", text.replace("2. Smaka", "3. Smaka"), "3. Smaka"],
  ["inga ingredienser", text.replaceAll("- ", ""), "Ris med smör"],
])("BR-11-D stoppar vid %s och säger var", (_, wrong, where) => {
  expect(() => readRecipe(wrong)).toThrow(where);
});

describe("BR-11-A startpaketet", () => {
  const withTag = (tag: string) => starterRecipes.filter(({ tags }) => tags.some((each) => each === tag));

  test("har de 71 godkända middagarna, var och en med eget nummer och namn", () => {
    expect(starterRecipes).toHaveLength(71);
    expect(new Set(starterRecipes.map(({ id }) => id)).size).toBe(71);
    expect(new Set(starterRecipes.map(({ title }) => title)).size).toBe(71);
  });

  test("räcker för veckans val", () => {
    const counts = ["fisk", "vego", "kyckling", "nöt", "fläsk", "enkel", "matlåda", "långkok"].map((tag) => [tag, withTag(tag).length]);
    // Five with blandfärs and two with falukorv are both nöt and fläsk.
    expect(Object.fromEntries(counts)).toEqual({ fisk: 12, vego: 18, kyckling: 12, nöt: 19, fläsk: 17, enkel: 33, matlåda: 37, långkok: 9 });
    expect(starterRecipes.filter(isQuick)).toHaveLength(19);
  });

  test("har minst en sorts mat på varje recept", () => {
    expect(starterRecipes.filter(({ tags }) => !hasFoodType(tags)).map(({ title }) => title)).toEqual([]);
  });

  test("BR-1-B får samma mattyper av förslaget som de som är satta för hand", () => {
    const typesIn = (tags: readonly string[]) => foodTypes.filter((type) => tags.includes(type));
    const suggested = starterRecipes.map((recipe) => [recipe.title, typesIn(suggestedTags(recipe))]);
    expect(suggested).toEqual(starterRecipes.map(({ title, tags }) => [title, typesIn(tags)]));
  });

  test("har inget kött och ingen fisk i vego", () => {
    const animal = /kyckling|kött|färs(?!k)|fläsk|bacon|korv|skinka|högrev|biff|lax|torsk|räk|tonfisk|fisk|kalvfond/iu;
    expect(withTag("vego").flatMap(({ ingredients }) => ingredients.map(({ original }) => original)).filter((row) => animal.test(row))).toEqual([]);
  });

  test("har ingen rätt utan kött som serveras med bär eller sylt, för den känns som en efterrätt", () => {
    expect(withTag("vego").filter(({ ingredients }) => ingredients.some(({ original }) => /bär|sylt|lingon/iu.test(original))).map(({ title }) => title)).toEqual([]);
  });

  test.each<[Allergy, RegExp]>([
    ["jordnötter", /jordnöt|satay/iu],
    ["nötter", /(?<!jord)nötter|mandel|pesto/iu],
    ["mjölk", /(?<!kokos)mjölk|(?<!jordnöts)smör|ost(?!ron)|grädd|fraiche|yoghurt|halloumi|mozzarella|parmesan|keso|tzatziki/iu],
    ["ägg", /ägg(?!plant)|majonnäs/iu],
    ["gluten", /vete|(?<!majs)mjöl(?!k|ig)|bröd|pasta(?!.*curry)|spagh?etti|nudlar|bulgur|soja|lasagne/iu],
    ["fisk", /lax|fisk|torsk/iu],
    ["skaldjur", /räk|mussl/iu],
    ["soja", /soja|tofu/iu],
    ["sesam", /sesam/iu],
    ["selleri", /selleri|fond/iu],
    ["senap", /senap|majonnäs/iu],
  ])("SYN-3-A har inget kvar med %s när det utesluts, sökt på ett annat sätt än i appen", (allergy, pattern) => {
    const left = starterRecipes.filter(({ ingredients }) => !exclusionOf({ ingredients, statedAllergies: [] }, { allergies: [allergy], dislikes: [] }));
    expect(left.length).toBeGreaterThan(0);
    expect(left.flatMap(({ ingredients }) => ingredients.map(({ original }) => original)).filter((row) => pattern.test(row))).toEqual([]);
  });

  test("säger när kyckling och färs är klara", () => {
    const risky = starterRecipes.filter(({ ingredients }) => ingredients.some(({ item }) => /^(?:kyckling(?!fond)|hel kyckling|nötfärs|blandfärs)/u.test(item)));
    expect(risky.length).toBeGreaterThan(20);
    expect(risky.filter(({ own_steps }) => !/genom(?:stekt|kokt)/u.test(own_steps)).map(({ title }) => title)).toEqual([]);
  });

  test("BR-7-B har bara varor som inköpslistan känner till", () => {
    const rows = starterRecipes.flatMap(({ ingredients }) => ingredients);
    expect(shoppingList(rows).filter(({ group }) => group === "other").map(({ name }) => name)).toEqual([]);
    const leftOut = rows.filter((row) => shoppingList([row]).length === 0).map(({ item }) => item);
    expect(new Set(leftOut)).toEqual(new Set(["vatten"]));
  });

  test("BR-7-A, BR-6-C har förpackning och pris på alla varor med mängd", () => {
    const measured = starterRecipes.flatMap(({ ingredients }) => shoppingList(ingredients)).filter(({ quantities }) => quantities.length > 0);
    expect(measured.filter((item) => !purchaseOf(item)).map(({ name, quantities }) => [name, ...quantities.map(({ unit }) => unit)])).toEqual([]);
  });

  test("är det som den senaste migrationen läser in", () => {
    const folder = new URL("../migrations/", import.meta.url);
    const latest = readdirSync(folder).filter((file) => file.endsWith("_starter_recipes.sql")).sort().at(-1) ?? "none";
    expect(readFileSync(new URL(latest, folder), "utf8")).toBe(migrationFor(starterRecipes));
  });
});
