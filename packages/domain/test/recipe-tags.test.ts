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

test("BR-1-B en okänd vara döljer inte kött och fisk som säkert finns, men stoppar vego", () => {
  expect(typesOf(clear("högrev"), clear("drakfrukt"))).toEqual(["nöt"]);
  expect(typesOf(clear("laxfilé"), clear("korv"))).toEqual(["fisk"]);
  expect(typesOf(clear("halloumi"), clear("drakfrukt"))).toEqual([]);
});

test.each([
  ["benfri högrev", ["nöt"]],
  ["grytbitar av nötkött", ["nöt"]],
  ["fransyska", ["nöt"]],
  ["högrev i grytbitar", ["nöt"]],
  ["grytbitar av högrev", ["nöt"]],
  ["oxkinder", ["nöt"]],
  ["malet nötkött", ["nöt"]],
  ["lammbringa", ["annat"]],
  ["torskryggar", ["fisk"]],
  ["bacontärningar", ["fläsk"]],
])("BR-1-B %s känns igen som %j", (item, types) => {
  expect(typesOf(clear(item))).toEqual(types);
});

test.each("kålrot, kanelstång, steklökar, pärllök, ljus soja, flytande margarin, citrongräs, limeblad, brysselkål, wokgrönsaker, grillkrydda, italiensk kryddmix, konjak, svartvinbärsgelé".split(", "))("BR-1-B %s är vegetariskt", (item) => {
  expect(typesOf(clear(item))).toEqual(["vego"]);
});

test("BR-1-B, BR-1-C boeuf bourguignon på 90 minuter är nöt och långkok", () => {
  const items = ["högrev", "steklökar", "champinjoner", "morötter", "rödvin", "kalvfond", "tomatpuré", "lagerblad", "timjan", "vetemjöl", "potatis", "mjölk", "smör", "drakfrukt"];
  expect(suggestedTags({ minutes: 90, ingredients: items.map(clear) })).toEqual(["nöt", "långkok"]);
});

test.each([
  ...["högrev", "Benfri högrev", "grytbitar av nötkött", "nötkött", "lammlägg", "fläskkarré", "högrevsbitar", "högrev i grytbitar", "grytbitar av högrev", "oxkinder"].map((item) => [item, 90, true] as const),
  ["högrev", 89, false],
  ...["nötfärs", "högrevsfärs", "hel kyckling", "kalvfond", "bacon", "malet nötkött", "strimlat nötkött", "grytbitar av kyckling", "rökt karré", "högrev eller tofu"].map((item) => [item, 119, false] as const),
] as const)("BR-1-C %s i %i minuter är långkok: %s", (item, minutes, isSlow) => {
  expect(suggestedTags({ minutes, ingredients: [clear(item)] }).includes("långkok")).toBe(isSlow);
});

test("BR-1-B en olöst rad räknas som en okänd vara", () => {
  expect(typesOf({ status: "unsure", original: "lite lax" })).toEqual([]);
});

test.each(["kalvfond", "hönsbuljong", "fisksås", "röd currypasta", "gräddsås"])("BR-1-B %s gör inte ett recept vegetariskt, men stör inte heller", (item) => {
  expect(typesOf(clear(item))).toEqual([]);
  expect(typesOf(clear(item), clear("laxfilé"))).toEqual(["fisk"]);
});

test.each(["kan bytas mot lax", "servera gärna med bacon om du vill"])("BR-1-B en överhoppad rad som inte går att läsa helt säger inget om mattypen: %s", (row) => {
  expect(typesOf(skipped(row))).toEqual([]);
});

test("BR-1-B peppar från kvarn är ingen okänd vara", () => {
  expect(typesOf(skipped("svartpeppar från kvarn"))).toEqual(["vego"]);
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
