import { expect, test } from "vitest";
import { nutritionTexts } from "./nutrition.texts";

test("BR-4-A värdena visas i hela kcal och gram", () => {
  const portion = { kcal: 1234.4, protein: 35.5, fat: 0.4, carbohydrates: 60, fiber: 7.2 };
  const values = nutritionTexts.values([portion, portion]);
  expect(values.map(([, value]) => value.replace(/\s/gu, " "))).toEqual(["1 234 kcal", "36 g", "0 g", "60 g", "7 g"]);
});

test("BR-4-B ett spann visas i jämna 50 kcal utåt och hela gram, och som en siffra när ändarna är lika", () => {
  const values = nutritionTexts.values([{ kcal: 461, protein: 20.4, fat: 9.6, carbohydrates: 60, fiber: 7.1 }, { kcal: 588, protein: 31, fat: 14, carbohydrates: 71, fiber: 7.2 }]);
  expect(values.map(([, value]) => value.replace(/\s/gu, " "))).toEqual(["450–600 kcal", "20–31 g", "10–14 g", "60–71 g", "7 g"]);
});

test("BR-4-B en rad i en lista visar spannet per portion", () => {
  const text = nutritionTexts.perPortion({ servings: 4, ingredients: [rice, { status: "clear", original: "500 g lammfärs", item: "lammfärs", amount: 500, unit: "g" }] });
  expect(text).toMatch(/^\d00–\d50\u00a0kcal\/portion$|^\d50–\d00\u00a0kcal\/portion$|^\d00–\d00\u00a0kcal\/portion$|^\d50–\d50\u00a0kcal\/portion$/u);
});

test("BR-4-B BR-4-C raderna namnges som de stod i receptet", () => {
  expect(nutritionTexts.unknown(["4 skivor bröd", "1 dl salsa"])).toContain(": 4 skivor bröd och 1 dl salsa.");
  expect(nutritionTexts.similar([{ row: "1 dl rårörda lingon", to: "lingonsylt" }, { row: "4 skivor bröd", to: "vitt formbröd" }])).toBe(
    "Räknat som liknande vara: 1 dl rårörda lingon (lingonsylt) och 4 skivor bröd (vitt formbröd).",
  );
  expect(nutritionTexts.leftOut(["2 msk kalvfond"])).toBe("Inte medräknat: 2 msk kalvfond.");
});

test("BR-4-B BR-4-C en rad som står två gånger i receptet nämns en gång", () => {
  const twice = ["1 tsk torkad timjan", "1 tsk kummin", "1 tsk Torkad timjan"];
  expect(nutritionTexts.leftOut(twice)).toBe("Inte medräknat: 1 tsk torkad timjan och 1 tsk kummin.");
  expect(nutritionTexts.without(twice)).toContain("Räknat utan 1 tsk torkad timjan och 1 tsk kummin,");
  expect(nutritionTexts.unknown(twice)).toContain(": 1 tsk torkad timjan och 1 tsk kummin.");
  expect(nutritionTexts.similar([...twice, "1 st lök"].map((row) => ({ row, to: "x" })))).toBe("Räknat som liknande vara: 1 tsk torkad timjan (x), 1 tsk kummin (x) och 1 st lök (x).");
});

const dragonFruit = { status: "clear", original: "1 st drakfrukt", item: "drakfrukt", amount: 1, unit: "st" } as const;
const rice = { status: "clear", original: "400 g ris", item: "ris", amount: 400, unit: "g" } as const;

test("BR-4-A en rad i en lista visar kcal per portion, avrundat som på receptet", () => {
  const text = nutritionTexts.perPortion({ servings: 4, ingredients: [rice] });
  expect(text).toBe("352\u00a0kcal/portion");
});

test("BR-4-B när en rad inte är med står det minst, nedåt till jämna 50 kcal", () => {
  expect(nutritionTexts.perPortion({ servings: 4, ingredients: [rice, dragonFruit] })).toBe("minst 350\u00a0kcal/portion");
  const values = nutritionTexts.values([{ kcal: 32.4, protein: 20.6, fat: 9.6, carbohydrates: 60, fiber: 0 }]);
  expect(values.map(([, value]) => value.replace(/\s/gu, " "))).toEqual(["minst 32 kcal", "20 g", "9 g", "60 g", "0 g"]);
  expect(nutritionTexts.without(["500 g drakfrukt", "lite av varje"])).toBe("Räknat utan 500 g drakfrukt och lite av varje, som appen är osäker på. Värdena kan vara högre.");
});

test("BR-4-B ett recept utan någon vara att räkna på får ingen text", () => {
  expect(nutritionTexts.perPortion({ servings: 4, ingredients: [dragonFruit] })).toBe("");
});

test("BR-4-D gränserna för de valda filtren och antalet recept utan näring går att läsa", () => {
  expect(nutritionTexts.limits(["kalorisnål"])).toBe("Högst 500\u00a0kcal per portion.");
  expect(nutritionTexts.limits(["proteinrik", "fiberrik"])).toBe("Minst 20 procent av energin från protein. Minst 1,5 g fiber per 100\u00a0kcal.");
  expect(nutritionTexts.missing(1)).toBe("1 recept visas inte, eftersom appen inte är säker på näringen.");
});
