import { expect, test } from "vitest";
import { nutritionOf, parseIngredient, type AmountRow } from "../src/index.ts";
import { productFor } from "../src/products.ts";
import { wareTable } from "../src/nutrition-wares.ts";
import { foodTable } from "../src/foods.ts";
import { readWares } from "../src/read-wares.ts";

/** Made up and easy to count with by hand. Number, name, version, then per 100 g: kcal, protein, fat, carbohydrates, fiber, and percent of waste. */
const foods = `
  1 | Potatis rå | 2026-01-01 | 80 | 2 | 0 | 16 | 2 | 20
  2 | Smör | 2026-01-01 | 750 | 0 | 80 | 1 | 0 | 0
  3 | Mjölk | 2026-01-01 | 60 | 3 | 3 | 5 | 0 | 0
  4 | Ris okokt | 2026-01-01 | 350 | 8 | 1 | 76 | 1 | 0
  5 | Ägg | 2026-01-01 | 140 | 12 | 10 | 0 | 0 | 10
  6 | Äggula | 2026-01-01 | 300 | 16 | 28 | 2 | 0 | 0
  7 | Lax hel | 2026-01-01 | 200 | 20 | 14 | 0 | 0 | 35
  8 | Räka | 2026-01-01 | 80 | 18 | 1 | 0 | 0 | 60
  9 | Kokosmjölk | 2026-01-01 | 170 | 1 | 18 | 0 | 1 | 0
  10 | Kikärtor konserv | 2026-01-01 | 120 | 7 | 3 | 16 | 5 | 0
  11 | Bönor vita torkade | 2026-01-01 | 300 | 20 | 2 | 45 | 18 | 0
  12 | Salladsost | 2026-01-01 | 260 | 16 | 22 | 1 | 0 | 0
  13 | Karré | 2026-01-01 | 200 | 18 | 14 | 0 | 0 | 40
`;
const wares = readWares({
  foods,
  wares: `
  potatis | 1
  smör | 2
  mjölk | 3 | 1 dl = 100 g
  ris | 4
  ägg | 5
  äggula | 6 | 1 st = 20 g
  äggulor | 6 | 1 st = 20 g
  laxfilé | 7 | utan avfall
  räkor | 8 | utan avfall, skalade
  kokosmjölk | 9 | 1 dl = 100 g
  kikärtor | 10
  torkade vita bönor | 11
  honung | 99
  fetaost | 12 | som salladsost
  bananer | 1 | 1 st = 100 g
  bacon | 2 | 1 skiva = 10 g
  fläskkarré | 13 | säger ben
  fläskkotletter | 13 | som kotlett med fettkant
`,
});

/** As a recipe has it when it is saved. */
function row(original: string): AmountRow {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return { status: "unsure", original };
  const [item = ""] = parsed.items;
  return { status: "clear", original, item: parsed.items.length > 1 ? parsed.items.join(parsed.pick === "one" ? " eller " : " och ") : item, amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
const nutrition = (...rows: readonly (string | AmountRow)[]) => nutritionOf({ servings: 4, ingredients: rows.map((each) => (typeof each === "string" ? row(each) : each)) }, wares);
const kcal = (...rows: readonly string[]) => {
  const found = nutrition(...rows);
  return found.kind === "known" ? found.perPortion.kcal : found.rows;
};

test("BR-4-A näringen per portion är summan av raderna delad med receptets portioner", () => {
  // 1 000 g potatoes are 800 g to eat: 640 kcal, 16 g protein, 128 g carbohydrates, 16 g fiber. 100 g butter: 750 kcal, 80 g fat, 1 g carbohydrates. 2 dl milk: 120 kcal, 6, 6 and 10 g.
  const found = nutrition("1 kg potatis", "100 g smör", "2 dl mjölk");
  if (found.kind !== "known") throw new Error("not known");
  expect(found.leftOut).toEqual([]);
  expect(found.perPortion.kcal).toBeCloseTo(1510 / 4);
  expect(found.perPortion.protein).toBeCloseTo(22 / 4);
  expect(found.perPortion.fat).toBeCloseTo(86 / 4);
  expect(found.perPortion.carbohydrates).toBeCloseTo(139 / 4);
  expect(found.perPortion.fiber).toBeCloseTo(16 / 4);
});

test.each([
  ["styck, med vikten från prislistan", "2 ägg", (120 * 0.9 * 1.4) / 4],
  ["dl av något som köps i gram", "1 dl smör", (95 * 7.5) / 4],
  ["msk av något flytande", "4 msk mjölk", (60 * 0.6) / 4],
  ["burk av något flytande", "1 burk kokosmjölk", (400 * 1.7) / 4],
  ["filé har inget avfall", "400 g laxfilé", 200],
  ["skalade räkor har inget avfall", "400 g räkor, skalade", 80],
  ["äggula är inte ett helt ägg", "4 äggulor", 60],
  ["okokt ris", "400 g ris", 350],
  ["benfri karré har inget avfall", "1 kg benfri fläskkarré", 500],
  ["benfri i en anteckning", "1 kg fläskkarré (benfri)", 500],
  ["karré utan ben", "1 kg fläskkarré utan ben", 500],
  ["karré med ben", "1 kg fläskkarré med ben", 300],
  ["kotletter har ben när raden inte säger något", "4 fläskkotletter", (500 * 0.6 * 2) / 4],
  ["kotletter som helst är benfria kan ha ben", "4 fläskkotletter, gärna benfria", 150],
  ["benfria kotletter", "4 benfria fläskkotletter", 250],
  ["styck, med vår egen vikt", "4 bananer", 64],
  ["skiva, med vår egen vikt", "4 skivor bacon", 75],
  ["vara som heter torkad", "400 g torkade vita bönor", 300],
  ["ris som uttryckligen är okokt", "400 g ris (okokt)", 350],
  ["skalad vikt har inget avfall", "400 g potatis (skalad vikt)", 80],
  ["burk med samma storlek som prislistans", "1 burk kokosmjölk (400 ml)", (400 * 1.7) / 4],
  ["vikt i gram med styckvikt i en anteckning", "600 g laxfilé (à 150 g)", 300],
])("BR-4-A räknar om mängden till gram: %s", (_name, original, expected) => {
  expect(kcal(original)).toBeCloseTo(expected);
});

test.each([
  ["en vara utan näring", "200 g drakfrukt"],
  ["en vara vars livsmedel inte har hämtats", "2 msk honung"],
  ["en mängd som inte går att räkna om", "3 skivor potatis"],
  ["en vara utan mängd som inte är en krydda", "smör till stekning"],
  ["kokt ris, eftersom värdena gäller okokt", "400 g kokt ris"],
  ["räkor som kan ha skal", "400 g räkor"],
  ["ett val mellan två varor", "2 msk smör eller mjölk"],
  ["en osäker rad", "lite av varje"],
  ["en annan fetthalt än värdena kan gälla", "2 dl mjölk (0,5 %)"],
  ["en annan fetthalt i en vara som bara liknar", "150 g fetaost (10 %)"],
  ["en mager variant", "2 dl mjölk, mager"],
  ["torkad vara, eftersom värdena gäller burk", "400 g kikärtor (torkad vikt)"],
  ["karré som inte säger om den har ben", "1 kg fläskkarré"],
  ["karré som helst är benfri", "1 kg fläskkarré, gärna benfri"],
  ["karré som inte är benfri", "1 kg fläskkarré (inte benfri)"],
  ["filé med ben, eftersom vi inte vet hur mycket som är ben", "600 g laxfilé med ben"],
  ["torra kikärtor", "400 g kikärtor (torra)"],
  ["blötlagda kikärtor", "400 g kikärtor (lagda i blöt)"],
  ["tillagat ris", "400 g ris, tillagat"],
  ["förkokt ris", "400 g ris (förkokt)"],
  ["stekt fisk, eftersom värdena gäller rå", "400 g laxfilé, stekt"],
  ["en styckvara med egen vikt", "4 laxfiléer (ca 600 g)"],
  ["en styckvara med samma vikt som en vanlig burk", "4 laxfiléer (400 g)"],
  ["en burk med annan storlek än prislistans", "1 burk kokosmjölk (165 ml)"],
  ["olja som maten friteras i", "5 dl smör till fritering"],
  ["ett val i en anteckning", "2 dl mjölk (eller 1 dl grädde)"],
  ["räkor som helst är skalade", "400 g räkor (gärna skalade)"],
  ["räkor där bara en del är skalad", "500 g räkor, 200 g skalade"],
])("BR-4-B visar ingen siffra utan säger vilken rad det gäller: %s", (_name, original) => {
  expect(nutrition("1 kg potatis", original)).toEqual({ kind: "unknown", rows: [original] });
});

test("BR-4-B en rad som hoppades över stoppar uträkningen, men inte en rubrik", () => {
  const skipped = (original: string): AmountRow => ({ status: "skipped", original });
  expect(nutrition(skipped("Till servering:"), "400 g ris")).toMatchObject({ kind: "known" });
  expect(nutrition("400 g ris", skipped("jordnötter till servering"))).toEqual({ kind: "unknown", rows: ["jordnötter till servering"] });
});

test("BR-4-C salt, kryddor och vatten utan mängd, och vatten med mängd, stoppar inte uträkningen", () => {
  expect(nutrition("400 g ris", "salt och svartpeppar", "färsk persilja", "vatten", "8 dl vatten")).toMatchObject({ kind: "known", perPortion: { kcal: 350 }, leftOut: [] });
});

test("BR-4-C kryddor och fond med mängd men utan näringsvärde räknas inte med, och namnges", () => {
  expect(nutrition("400 g ris", "2 tsk torkad oregano", "2 msk kalvfond")).toMatchObject({ kind: "known", perPortion: { kcal: 350 }, leftOut: ["2 tsk torkad oregano", "2 msk kalvfond"] });
});

test.each(["2 tsk chilipulver", "1 tsk timjan", "1 tsk torkad rosmarin", "1 krm muskotnöt", "1 tsk rökt paprikapulver", "1 tsk mald spiskummin", "1 tsk mald ingefära", "1 kanelstång", "1 tsk örtsalt", "2 msk oxfond", "2 msk koncentrerad kalvfond", "3 msk kapris", "2 msk röd currypasta"])(
  "BR-4-C känner igen kryddor och fond som inte finns i prislistan: %s",
  (original) => {
    expect(nutrition("400 g ris", original)).toMatchObject({ kind: "known", leftOut: [original] });
  },
);

test("BR-4-A en vara som räknas som en liknande namnges, med vad den räknades som", () => {
  expect(nutrition("200 g fetaost", "400 g ris")).toMatchObject({ kind: "known", perPortion: { kcal: 480 }, similar: [{ row: "200 g fetaost", to: "salladsost" }] });
  expect(nutrition("400 g ris")).toMatchObject({ kind: "known", similar: [] });
});

test("BR-4-C grillspett är inte mat och nämns inte", () => {
  expect(nutrition("400 g ris", "8 grillspett")).toMatchObject({ kind: "known", leftOut: [] });
});

test("BR-4-A varje kopplad vara finns i appen och har hämtade värden", () => {
  const real = readWares({ wares: wareTable, foods: foodTable });
  const names = wareTable.trim().split("\n").map((line) => line.split("|")[0]?.trim() ?? "");
  // The values are looked up by the product's own name, except for egg yolks, which are on the list as eggs.
  expect(names.filter((name) => productFor(name)?.name !== name)).toEqual(["äggula", "äggulor"]);
  expect(names.filter((name) => !real.has(name))).toEqual([]);
});

test.each(["  smör | 2 | 1 dl", "  smör", "  smör | två"])("BR-4-A en felskriven koppling stoppar allt: %s", (line) => {
  expect(() => readWares({ wares: line, foods })).toThrow("Wrong ware");
});

test.each(["2 | Smör | 2026-01-01 | 750 | 0 | 80 | 1 | 0", "2 | Smör | 2026-01-01 | 750 | noll | 80 | 1 | 0 | 0"])("BR-4-A ett felskrivet livsmedel stoppar allt: %s", (line) => {
  expect(() => readWares({ wares: "smör | 2", foods: line })).toThrow("Wrong food");
});
