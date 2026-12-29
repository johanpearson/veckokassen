import { expect, test } from "vitest";
import { type DishToPlace, forDaysLeft, layOutWeek } from "@veckokassen/domain";

const kinds: Readonly<Record<string, Omit<DishToPlace, "id">>> = {
  fisk: { minutes: 45, tags: ["fisk"] },
  snabb: { minutes: 30, tags: ["vego"] },
  långkok: { minutes: 180, tags: ["nöt", "långkok"] },
  annan: { minutes: 45, tags: ["kyckling"] },
};
/** "fisk 1", "fisk 2" and so on. */
const dishesOf = (ids: readonly string[]): DishToPlace[] => ids.map((id) => ({ id, minutes: 45, tags: [], ...kinds[id.split(" ")[0] ?? ""] }));
const [mon, tue, wed, thu, fri, sat, sun] = [1, 2, 3, 4, 5, 6, 7] as const;
const wholeWeek = [mon, tue, wed, thu, fri, sat, sun];

test.each([
  ["fisken först, det snabba på vardagar och långkoket på lördag", ["långkok 1", "annan 1", "snabb 1", "fisk 1"], wholeWeek, { "fisk 1": mon, "snabb 1": tue, "annan 1": wed, "långkok 1": sat }],
  ["två fiskrätter och två långkok i en full vecka", ["långkok 1", "fisk 1", "annan 1", "snabb 1", "långkok 2", "fisk 2", "annan 2"], wholeWeek, { "fisk 1": mon, "fisk 2": tue, "snabb 1": wed, "annan 1": thu, "annan 2": fri, "långkok 1": sat, "långkok 2": sun }],
  ["det snabba får vardagarna före det som tar längre tid", ["annan 1", "annan 2", "snabb 1", "snabb 2", "snabb 3", "snabb 4", "snabb 5"], wholeWeek, { "snabb 1": mon, "snabb 2": tue, "snabb 3": wed, "snabb 4": thu, "snabb 5": fri, "annan 1": sat, "annan 2": sun }],
  ["från onsdag, bara på dagarna som är kvar", ["annan 1", "långkok 1", "snabb 1", "fisk 1", "annan 2"], [wed, thu, fri, sat, sun], { "fisk 1": wed, "snabb 1": thu, "annan 1": fri, "långkok 1": sat, "annan 2": sun }],
  ["på helgen får fisken lördagen", ["långkok 1", "fisk 1"], [sat, sun], { "fisk 1": sat, "långkok 1": sun }],
  ["ett tredje långkok hamnar på en vardag", ["långkok 1", "långkok 2", "långkok 3"], wholeWeek, { "långkok 1": sat, "långkok 2": sun, "långkok 3": mon }],
  ["snabbt på helgen när vardagarna är slut", ["snabb 1", "snabb 2"], [fri, sat], { "snabb 1": fri, "snabb 2": sat }],
  ["andra rätter i den ordning de kommer, på de lediga dagarna", ["annan 2", "annan 1"], [tue, thu, fri], { "annan 2": tue, "annan 1": thu }],
  ["den som inte får plats får ingen dag", ["annan 1", "annan 2"], [sun], { "annan 1": sun }],
] as const)("BR-15-A %s", (_name, ids, freeDays, expected) => {
  expect(Object.fromEntries(layOutWeek(dishesOf(ids), freeDays))).toEqual(expected);
});

const choices = { dinners: 7, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
test.each([
  ["en hel vecka ändrar inget, inte ens val som inte går ihop", { fisk: 3, vego: 3, kyckling: 3 }, 7, {}],
  ["fem dagar kvar ger fem middagar", { fisk: 2, vego: 2, nöt: 1 }, 5, { dinners: 5 }],
  ["den som vill ha färre middagar än dagarna får det", { dinners: 3 }, 5, { dinners: 3 }],
  ["tre dagar kvar minskar de vanligaste mattyperna först, så att valen får plats", { fisk: 2, vego: 2, nöt: 1 }, 3, { dinners: 3, fisk: 1, vego: 1 }],
  ["det som är minst ett antal blir fritt i stället för 0", { fisk: 1, kyckling: 1, nöt: 1, atLeast: ["kyckling", "nöt"] }, 1, { dinners: 1, kyckling: null, nöt: null }],
  ["det som är 0 eller fritt är kvar", { fisk: 3, vego: 0 }, 1, { dinners: 1, fisk: 1 }],
] as const)("BR-15-C %s", (_name, wanted, days, expected) => {
  const before = { ...choices, ...wanted };
  expect(forDaysLeft(before, days)).toEqual({ ...before, ...expected });
});
