import { expect, test } from "vitest";
import { rowsOf } from "./rows-of";
import { summaryOf } from "./trial-summary";
import type { Trial } from "./try-receptapi";

const recipe = { title: "Hemlig rätt", minutes: 30, servings: null };
const trial: Trial = {
  searches: [{ query: "tag=vegetariskt", total: 120 }],
  recipes: [
    { ...recipe, id: "a", url: "https://www.exempel.se/a", tags: ["vardag", "snabbt"], rows: ["2 dl ris", "en rejäl näve bladpersilja"] },
    { ...recipe, id: "b", url: "https://www.exempel.se/b", tags: ["vardag"], rows: ["400 g halloumi"] },
    { ...recipe, id: "c", url: "https://annan.example/c", tags: [], rows: ["Till servering:", "1 gul lök"] },
  ],
  calls: 5,
  remaining: 95,
  stopped: null,
};

test("BR-11-D sammanfattningen räknar rader, källor och taggar, utan text från recepten", () => {
  const [first, second, ...rest] = rowsOf(trial);
  const marked = [first ?? [], (second ?? []).map((row) => ({ ...row, isWrong: true })), ...rest];
  expect(summaryOf(trial, marked)).toEqual([
    "5 anrop, 95 kvar i dag",
    "Sökningar: tag=vegetariskt 120",
    "3 recept, 4 rader: 2 säkra, 1 osäkra, 1 felaktiga",
    "3 med tid, 0 med portioner",
    "Källor: exempel.se 2, annan.example 1",
    "Taggar: vardag 2, snabbt 1",
  ]);
});

test("BR-11-A ett stopp står med", () => {
  const stopped = { ...trial, searches: [], recipes: [], calls: 1, remaining: null };
  expect(summaryOf({ ...stopped, stopped: { status: 429 } }, [])).toEqual(["1 anrop, okänt antal kvar i dag", "Stoppat med svar 429, troligen av robotspärren"]);
  expect(summaryOf({ ...stopped, remaining: 0, stopped: { status: 429 } }, [])).toContain("Stoppat med svar 429, dagens anrop är slut");
  expect(summaryOf({ ...stopped, stopped: { status: 401 } }, [])).toContain("Stoppat med svar 401");
  expect(summaryOf({ ...stopped, stopped: { status: null } }, [])).toContain("Stoppat utan läsbart svar");
});
