import { expect, test } from "vitest";
import { boughtOften } from "../src/index.ts";

/** The latest first. */
const weeks = ["2021-W01", "2020-W53", "2020-W52", "2020-W51", "2020-W50", "2020-W49", "2020-W48", "2020-W47"];
const bought = (item: string, inWeeks: readonly string[]) => inWeeks.map((week) => ({ item, week }));
const often = (purchases: ReturnType<typeof bought>, answered: readonly string[] = []) => boughtOften({ purchases, weeks, answered });

test("BR-18-D en vara som är köpt i minst 5 av de senaste 8 veckorna föreslås med antalet veckor, den vanligaste först", () => {
  const purchases = [...bought("ost", weeks.slice(3)), ...bought("havremjölk", weeks.slice(0, 6)), ...bought("kaffe", weeks.slice(0, 4)), ...bought("bröd", weeks.slice(0, 5))];
  expect(often(purchases)).toEqual([{ ware: "havremjölk", weeks: 6 }, { ware: "bröd", weeks: 5 }, { ware: "ost", weeks: 5 }]);
});

test("BR-18-D flera köp i samma vecka räknas som en", () => {
  expect(often(bought("ost", [...weeks.slice(0, 4), ...weeks.slice(0, 4)]))).toEqual([]);
});

test("BR-18-D köp i andra veckor räknas inte", () => {
  expect(often(bought("ost", ["2021-W02", ...weeks.slice(0, 4), "2020-W46", "2020-W01"]))).toEqual([]);
});

test("BR-18-D det som redan bevakas eller som hushållet har sagt nej till föreslås inte", () => {
  const purchases = ["ost", "kaffe", "bröd"].flatMap((item) => bought(item, weeks));
  expect(often(purchases, ["kaffe", "ost"])).toEqual([{ ware: "bröd", weeks: 8 }]);
});

test("BR-18-D utan historik föreslås inget", () => {
  expect(often([])).toEqual([]);
});
