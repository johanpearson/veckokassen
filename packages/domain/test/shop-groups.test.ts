import { expect, test } from "vitest";
import { allergies, exclusionOf, nutritionOf, ownWare, shoppingList, suggestedTags, usuallyAtHome } from "../src/index.ts";

const groupOf = (item: string) => shoppingList([{ item, amount: 1, unit: "st" }])[0]?.group;

test.each([
  ["meat", ["lax", "hokifilé", "fläskfärs", "kalvfärs", "rökt lax", "chorizo", "köttbullar", "kycklingfilé i bitar"]],
  ["dairy", ["matlagningsyoghurt", "standardmjölk", "vispgrädde", "västerbottensost", "äggvita", "grekisk yoghurt 10%"]],
  ["produce", ["spenat", "körsbärstomater", "färsk timjan", "röd chili", "päron", "färskpotatis"]],
  ["pantry", ["runda knäckebröd", "kokosmjölk", "fiskfond", "hummerfond", "nudlar", "passerade tomater", "torkad timjan", "strösocker"]],
  // The last word alone would put these on another shelf, or on none.
  ["pantry", ["bostongurka", "ättiksgurka", "klyftpotatis", "surkål", "vegofärs", "oregano", "frysta hallon", "frysta räkor", "fiskpinnar", "korvbröd", "majs på burk", "cola zero", "tårta", "baguette", "nachochips", "choklad", "mango chutney", "ananas i egen saft", "kondenserad mjölk", "torrjäst", "soltorkade tomater", "krossad ananas", "pressgurka", "katrinplommon", "enbär", "mandelsmör", "sweet chili sauce", "vegobiff", "ljus sirap"]],
  ["meat", ["räksallad", "fiskbullar", "leverpastej", "fiskgratängbitar", "kolja", "lammlägg", "fläsklägg", "vildsvin", "spädgris", "rökt makrill", "färsk tonfisk", "kycklingsallad"]],
  ["produce", ["färsk oregano", "färska kryddor", "blomkålshuvud", "basilikablad", "gröna bönor", "färska bönor", "färsk majs", "färska lingon", "färsk gurkmeja"]],
])("BR-7-B en vara som inte står i varulistan hamnar efter sin sort: %s", (group, names) => {
  expect(names.map((name) => [name, groupOf(name)])).toEqual(names.map((name) => [name, group]));
});

test("BR-7-B en vara som appen inte känner igen, eller som inte är mat, ligger kvar i Övrigt", () => {
  const names = ["sumak", "drakfrukt", "babyolja", "badsalt", "blöjor strl 4", "hundmat", "disksvamp", "tandkräm", "badsvamp", "motorolja", "massageolja", "rakgelé", "fågelfrön", "nagelfil", "kompost", "kattmat tonfisk", "diskmedel citron"];
  expect(names.filter((name) => groupOf(name) !== "other")).toEqual([]);
});

test("BR-7-B, BR-16-A en vara som hushållet skriver själv får avdelning på samma sätt", () => {
  expect(["2 runda knäckebröd", "500 g lax", "matlagningsyoghurt", "2 sumak"].map((text) => ownWare(text).product.group)).toEqual(["pantry", "meat", "dairy", "other"]);
});

test("BR-7-B ett alternativ hamnar där det första kända ligger", () => {
  expect(groupOf("lax eller sumak")).toBe("meat");
  expect(groupOf("sumak eller kvarg")).toBe("dairy");
  // One that the app knows comes before a guess.
  expect(groupOf("vegofärs eller nötfärs")).toBe("meat");
});

test.each([
  ["hokifilé", { excluded: "allergy fisk", nutrition: "unknown", tags: ["fisk", "enkel"] }],
  ["fläskfärs", { excluded: undefined, nutrition: "span", tags: ["fläsk", "enkel"] }],
  ["matlagningsyoghurt", { excluded: "allergy mjölk", nutrition: "span", tags: ["vego", "enkel"] }],
  ["nudlar", { excluded: "allergy gluten", nutrition: "span", tags: ["vego", "enkel"] }],
])("BR-7-B avdelningen är en gissning, så den ändrar inte vad appen vet om %s", (item, expected) => {
  const ingredients = [{ status: "clear", original: `200 g ${item}`, item, amount: 200, unit: "g" }] as const;
  const exclusion = exclusionOf({ ingredients, statedAllergies: [] }, { allergies, dislikes: [] });
  expect({
    excluded: exclusion && `${exclusion.reason} ${exclusion.name}`,
    nutrition: nutritionOf({ servings: 4, ingredients }).kind,
    tags: suggestedTags({ minutes: 20, ingredients }),
  }).toEqual(expected);
});

test("BR-7-B, SYN-4-D en vara som bara gissas till skafferiet föreslås inte som något som brukar finnas hemma", () => {
  const marks = ["nudlar", "salt"].flatMap((item) => ["2020-W51", "2020-W52"].map((week) => ({ item, week, isAtHome: true })));
  expect(usuallyAtHome({ marks, week: "2020-W53" })).toEqual(["salt"]);
});
