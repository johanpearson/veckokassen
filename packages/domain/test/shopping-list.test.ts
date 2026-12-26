import { expect, test } from "vitest";
import { type ShoppingItem, shoppingList, type ShoppingRow, unitNames } from "../src/index.ts";

/** "2 st gul lök", or only "salt". */
function row(text: string): ShoppingRow {
  const [, amount, word, item = text] = /^([\d.]+) (\S+) (.+)$/u.exec(text) ?? [];
  const unit = unitNames.find((each) => each === word) ?? null;
  if (word && !unit) throw new Error(`Unknown unit: ${text}`);
  return { item, amount: amount ? Number(amount) : null, unit };
}

const listOf = (...rows: string[]) => shoppingList(rows.map(row));
const written = ({ name, quantities, hasUnmeasured }: ShoppingItem) =>
  [name, ...quantities.map(({ amount, unit }) => `${amount} ${unit}`), ...(hasUnmeasured ? ["mer"] : [])].join(" | ");
const writtenList = (...rows: string[]) => listOf(...rows).map(written);

test.each([
  [["1 st gul lök", "2 st gula lökar"], ["gul lök | 3 st"]],
  [["1 st morot", "2 st morötter"], ["morötter | 3 st"]],
  [["1 st purjolök", "1 st purjolökar"], ["purjolök | 2 st"]],
  [["1 st äpple", "2 st äpplen"], ["äpplen | 3 st"]],
  [["2 st ägg", "1 st äggula", "2 st äggulor"], ["ägg | 5 st"]],
  [["1 st röd paprika", "2 st röda paprikor"], ["röd paprika | 3 st"]],
  [["1 st rödlök", "2 st röda lökar"], ["rödlök | 3 st"]],
  [["1 st paprika", "2 st paprikor"], ["paprika | 3 st"]],
  [["1 st schalottenlök", "2 st schalottenlökar"], ["schalottenlök | 3 st"]],
  [["1 dl Ris", "2 dl  ris "], ["ris | 3 dl"]],
  [["1 msk kallpressad olivolja", "2 msk olivolja"], ["olivolja | 3 msk"]],
  [["20 g dill", "20 g färsk dill"], ["färsk dill | 40 g"]],
  [["1 kruka persilja", "1 kruka färsk persilja"], ["färsk persilja | 2 kruka"]],
])("BR-7-A samma vara blir en rad: %j", (rows, expected) => {
  expect(writtenList(...rows)).toEqual(expected);
});

test.each([
  ["olika lök", ["1 st gul lök", "1 st rödlök"]],
  ["färsk och malen", ["1 kruka koriander", "1 tsk mald koriander"]],
  ["en ört som kan vara torkad och en färsk", ["1 tsk koriander", "1 dl färsk koriander"]],
  ["en ört utan mängd, som kan vara torkad", ["dill", "20 g färsk dill"]],
  ["ingefära som kan vara malen", ["1 msk ingefära", "100 g färsk ingefära"]],
  ["olika soja", ["1 msk soja", "1 msk japansk soja"]],
  ["olika ris", ["2 dl jasminris", "2 dl risottoris"]],
])("BR-7-A olika varor slås inte ihop: %s", (_name, rows) => {
  expect(listOf(...rows)).toHaveLength(2);
});

test.each([
  ["gram och kilo", ["600 g potatis", "1 kg potatis"], "potatis | 1.6 kg"],
  ["hekto", ["3 hg potatis", "200 g potatis"], "potatis | 500 g"],
  ["gram som blir ett kilo", ["500 g nötfärs", "500 g nötfärs"], "nötfärs | 1 kg"],
  ["samma mått behålls", ["2 msk olivolja", "3 msk olivolja"], "olivolja | 5 msk"],
  ["skedar till deciliter", ["1 dl rapsolja", "2 msk rapsolja"], "rapsolja | 1.3 dl"],
  ["te- och matskedar", ["3 tsk majsstärkelse", "1 msk majsstärkelse"], "majsstärkelse | 2 msk"],
  ["deciliter till liter", ["6 dl mjölk", "6 dl mjölk"], "mjölk | 1.2 l"],
  ["milliliter", ["400 ml kokosmjölk"], "kokosmjölk | 400 ml"],
  ["centiliter till liter", ["80 cl mjölk", "80 cl mjölk"], "mjölk | 1.6 l"],
  ["utan avrundningsfel", ["0.1 dl mjölk", "0.2 dl mjölk"], "mjölk | 0.3 dl"],
  ["en tredjedel", ["1 msk smör", "1 tsk smör"], "smör | 1.33 msk"],
])("BR-7-A mängder räknas om: %s", (_name, rows, expected) => {
  expect(writtenList(...rows)).toEqual([expected]);
});

test.each([
  [["1 st vitkål", "500 g vitkål"], "vitkål | 500 g | 1 st"],
  [["2 dl kokosmjölk", "1 burk kokosmjölk", "1 burk kokosmjölk"], "kokosmjölk | 2 dl | 2 burk"],
  [["2 msk smör", "50 g smör"], "smör | 50 g | 2 msk"],
])("BR-7-A mängder som inte säkert går att räkna om visas var för sig: %j", (rows, expected) => {
  expect(writtenList(...rows)).toEqual([expected]);
  expect(writtenList(...rows.toReversed())).toEqual([expected]);
});

test("BR-7-A en vara utan mängd får ingen, och en delvis känd mängd sägs inte vara hela", () => {
  expect(writtenList("salt", "salt")).toEqual(["salt | mer"]);
  expect(writtenList("salt", "1 tsk salt")).toEqual(["salt | 1 tsk | mer"]);
});

test("BR-7-A salt och svartpeppar blir två varor", () => {
  expect(writtenList("salt och svartpeppar", "salt")).toEqual(["salt | mer", "svartpeppar | mer"]);
});

test("BR-7-A en mängd för två varor delas inte upp på en gissning", () => {
  expect(writtenList("2 dl persilja och dill")).toEqual(["persilja och dill | 2 dl"]);
});

test("BR-7-A vatten är inte med, men det som kan vara något annat är det", () => {
  expect(listOf("5 dl vatten", "vatten", "2 dl kallt vatten", "3 dl fingervarmt vatten", "1 dl pastavatten")).toEqual([]);
  expect(writtenList("salt och vatten")).toEqual(["salt | mer"]);
  expect(writtenList("5 dl vatten eller buljong", "1 l mineralvatten")).toEqual(["mineralvatten | 1 l", "vatten eller buljong | 5 dl"]);
});

test("BR-7-A alternativ blir en egen rad när inget av dem ändå ska köpas, i den första kända varans grupp", () => {
  expect(listOf("2 msk smör eller margarin", "1 msk olja").map(({ name, group }) => [name, group])).toEqual([["smör eller margarin", "dairy"], ["olja", "pantry"]]);
  expect(writtenList("1 msk smör eller margarin", "1 msk smör eller olja")).toEqual(["smör eller margarin | 1 msk", "smör eller olja | 1 msk"]);
});

test.each([
  [["2 msk smör eller margarin", "1 msk smör"], ["smör | 3 msk"]],
  [["96 g pancetta eller bacon", "140 g bacon"], ["bacon | 236 g"]],
  [["1 st gul lök", "1 st lök eller gula lökar"], ["gul lök | 2 st"]],
  [["1 dl drakfrukt", "1 dl ris eller drakfrukt"], ["drakfrukt | 2 dl"]],
  [["1 kruka persilja eller dill", "20 g dill"], ["färsk dill | 20 g | 1 kruka"]],
  [["smör eller margarin", "50 g smör"], ["smör | 50 g | mer"]],
])("BR-7-A alternativ läggs ihop med det av dem som ändå ska köpas: %j", (rows, expected) => {
  expect(writtenList(...rows)).toEqual(expected);
  expect(writtenList(...rows.toReversed())).toEqual(expected);
});

test("BR-7-B alternativ i ett mått som inte går att räkna om får en egen rad, så att varan behåller sitt pris", () => {
  expect(writtenList("140 g bacon", "2 skiva pancetta eller bacon")).toEqual(["bacon | 140 g", "pancetta eller bacon | 2 skiva"]);
  expect(writtenList("50 g smör", "1 msk smör eller margarin")).toEqual(["smör | 50 g | 1 msk"]);
});

test("BR-7-B varorna kommer i butikens ordning och sedan i bokstavsordning", () => {
  expect(listOf("salt", "1 st ägg", "2 dl ris", "1 burk drakfrukt", "500 g nötfärs", "1 st äpple", "1 st avokado").map(({ name, group }) => [group, name])).toEqual([
    ["produce", "avokado"],
    ["produce", "äpplen"],
    ["meat", "nötfärs"],
    ["dairy", "ägg"],
    ["pantry", "ris"],
    ["pantry", "salt"],
    ["other", "drakfrukt"],
  ]);
});

test("BR-7-B en okänd vara hamnar under Övrigt med receptets mängd, och samma namn blir en rad", () => {
  expect(listOf("2 st Drakfrukt", "1 st drakfrukt")).toEqual([{ name: "drakfrukt", group: "other", quantities: [{ amount: 3, unit: "st" }], hasUnmeasured: false }]);
  // A word that JavaScript objects already have.
  expect(listOf("1 st constructor")).toMatchObject([{ name: "constructor", group: "other" }]);
});
