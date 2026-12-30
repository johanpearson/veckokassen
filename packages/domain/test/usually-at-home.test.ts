import { expect, test } from "vitest";
import { usuallyAtHome } from "../src/index.ts";

/** The latest first. */
const weeks = ["2021-W01", "2020-W53", "2020-W52", "2020-W51", "2020-W50", "2020-W49"];
/** One letter for each week, the latest first: h at home, k bought, - not marked. */
const marks = (item: string, history: string) =>
  [...history].flatMap((mark, index) => (mark === "-" ? [] : [{ item, week: weeks[index] ?? "", isAtHome: mark === "h" }]));
const usual = (...history: ReturnType<typeof marks>[]) => usuallyAtHome({ marks: history.flat(), week: "2021-W02" });

test("SYN-4-B en skafferivara som var hemma två av de senaste fyra gångerna finns nog hemma, men inte en som var hemma en gång", () => {
  expect(usual(marks("salt", "hkkh"), marks("ris", "hkkk"))).toEqual(["salt"]);
});

test("SYN-4-B bara de fyra senaste gångerna räknas, och en vecka där varan inte är markerad är ingen gång", () => {
  expect(usual(marks("salt", "hkkkhh"))).toEqual([]);
  expect(usual(marks("salt", "h--kkh"))).toEqual(["salt"]);
  expect(usual(marks("salt", "hh"))).toEqual(["salt"]);
});

test("SYN-4-B veckan som visas och de efter den räknas inte", () => {
  expect(usuallyAtHome({ marks: marks("salt", "hhk"), week: "2020-W53" })).toEqual([]);
  expect(usuallyAtHome({ marks: marks("salt", "kkhh"), week: "2020-W53" })).toEqual(["salt"]);
});

test("SYN-4-D färskvaror och varor som appen inte känner till finns aldrig med, inte heller bröd som ligger bland skafferivarorna", () => {
  expect(usual(...["mjölk", "potatis", "laxfilé", "bröd", "drakfrukt", "salt"].map((item) => marks(item, "hhhh")))).toEqual(["salt"]);
});
