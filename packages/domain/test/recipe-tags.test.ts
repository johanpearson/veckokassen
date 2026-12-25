import { expect, test } from "vitest";
import { hasFoodType, isQuick, suggestedTags, type TagRow, toggledTag } from "../src/index.ts";

const clear = (item: string): TagRow => ({ status: "clear", original: item, item });
const skipped = (original: string): TagRow => ({ status: "skipped", original });
// Enough rows that the recipe is not simple, and nothing in them is meat.
const filling = ["ris", "gul lök", "vitlök", "salt", "olivolja", "smör", "morötter", "dill", "grädde", "citron"].map(clear);
const typesOf = (...rows: TagRow[]) => suggestedTags({ minutes: 45, ingredients: [...filling, ...rows] });

test.each([
  ["laxfilé", ["fisk"]],
  ["räkor", ["fisk"]],
  ["Kycklingfilé", ["kyckling"]],
  ["högrev", ["nöt"]],
  ["fläskkarré", ["fläsk"]],
  ["blandfärs", ["nöt", "fläsk"]],
  ["lammfärs", ["annat"]],
  ["rökt sidfläsk", ["fläsk"]],
  ["fläskkotletter med ben", ["fläsk"]],
  ["halloumi", ["vego"]],
  ["vegofärs", ["vego"]],
  ["vegansk kyckling", ["vego"]],
  ["salt och svartpeppar", ["vego"]],
  ["smör eller margarin", ["vego"]],
  ["malen kummin", ["vego"]],
  ["mjölk 3 %", ["vego"]],
  ["nötfärs eller blandfärs", []],
  ["laxfilé och räkor", ["fisk"]],
])("BR-1-B %s ger mattypen %j", (item, types) => {
  expect(typesOf(clear(item))).toEqual(types);
});

test("BR-1-B ett recept kan ha flera mattyper, alltid i samma ordning", () => {
  expect(typesOf(clear("bacon"), clear("kycklingfilé"))).toEqual(["kyckling", "fläsk"]);
});

test.each(["drakfrukt", "korv", "färs", "köttbullar", "kalkonfilé", "kött", "färsk tortellini", "tofu eller kycklingfilé", "kycklingkrydda", "baconlindad sparris", "skinklindad mozzarella", "ankfettsstekt potatis", "köttfri nötfärs", "biffar"])("BR-1-B %s är för osäkert för en mattyp", (item) => {
  expect(typesOf(clear(item))).toEqual([]);
});

test("BR-1-B en okänd vara gör mattypen osäker även när receptet har kött", () => {
  expect(typesOf(clear("högrev"), clear("drakfrukt"))).toEqual([]);
});

test("BR-1-B en olöst rad gör mattypen osäker", () => {
  expect(typesOf({ status: "unsure", original: "lite lax" })).toEqual([]);
});

test.each(["kalvfond", "hönsbuljong", "fisksås", "röd currypasta", "gräddsås"])("BR-1-B %s gör inte ett recept vegetariskt, men stör inte heller", (item) => {
  expect(typesOf(clear(item))).toEqual([]);
  expect(typesOf(clear(item), clear("laxfilé"))).toEqual(["fisk"]);
});

test("BR-1-B en överhoppad rad räknas också, men inte en underrubrik", () => {
  expect(typesOf(skipped("en rejäl näve bladpersilja"))).toEqual(["vego"]);
  expect(typesOf(skipped("stekt bacon till servering"))).toEqual(["fläsk"]);
  expect(typesOf(skipped("potatis och kött till servering"))).toEqual([]);
  expect(typesOf(skipped("sparris, baconlindad"))).toEqual([]);
  expect(typesOf(skipped("bacon eller tofu"))).toEqual([]);
  expect(typesOf(skipped("Till servering:"), clear("ris"))).toEqual(["vego"]);
});

test("BR-1-C få ingredienser föreslås som enkelt, och två timmar som långkok", () => {
  const nine = filling.slice(1);
  expect(suggestedTags({ minutes: 119, ingredients: nine })).toEqual(["vego", "enkel"]);
  expect(suggestedTags({ minutes: 119, ingredients: [...nine, skipped("dill")] })).toEqual(["vego", "enkel"]);
  expect(suggestedTags({ minutes: 119, ingredients: [...nine, clear("dill")] })).toEqual(["vego"]);
  expect(suggestedTags({ minutes: 120, ingredients: nine })).toEqual(["vego", "enkel", "långkok"]);
});

test("BR-1-C utan ingredienser finns inget att föreslå", () => {
  expect(suggestedTags({ minutes: 20, ingredients: [] })).toEqual([]);
});

test("BR-1-C snabbt är högst 30 minuter", () => {
  expect([1, 30, 31].map((minutes) => isQuick({ minutes }))).toEqual([true, true, false]);
});

test("BR-1-B vego går inte ihop med kött och fisk, men det gör allt annat", () => {
  expect(toggledTag(["vego", "enkel"], "fisk")).toEqual(["fisk", "enkel"]);
  expect(toggledTag(["nöt", "fläsk", "enkel"], "vego")).toEqual(["vego", "enkel"]);
  expect(toggledTag(["nöt"], "fläsk")).toEqual(["nöt", "fläsk"]);
  expect(toggledTag(["vego"], "matlåda")).toEqual(["vego", "matlåda"]);
  expect(toggledTag(["vego", "enkel"], "vego")).toEqual(["enkel"]);
});

test("BR-1-B ett recept med bara stil saknar mattyp", () => {
  expect(hasFoodType(["enkel", "matlåda"])).toBe(false);
  expect(hasFoodType(["enkel", "annat"])).toBe(true);
});
