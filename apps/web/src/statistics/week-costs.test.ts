import { expect, test } from "vitest";
import { weekCosts } from "./week-costs";

const wednesday = new Date(2021, 0, 6, 12);
const bought = (bought_on: string, kronor: number, item = "mjölk") => ({ bought_on, kronor, item });

test("BR-20-B kostnaden räknas ihop per vecka för den här veckan och de tre före, med den äldsta först", () => {
  const costs = weekCosts([bought("2021-01-04", 20.5), bought("2021-01-06", 30), bought("2021-01-03", 100), bought("2020-12-20", 7), bought("2020-12-13", 1000)], wednesday);
  expect(costs).toEqual([
    { week: "2020-W51", kronor: 7 },
    { week: "2020-W52", kronor: undefined },
    { week: "2020-W53", kronor: 100 },
    { week: "2021-W01", kronor: 50.5 },
  ]);
});

test("BR-20-B veckorna börjar med den första som har ett pris, och den här veckan är alltid med", () => {
  expect(weekCosts([bought("2020-12-28", 100)], wednesday)).toEqual([
    { week: "2020-W53", kronor: 100 },
    { week: "2021-W01", kronor: undefined },
  ]);
});

test("BR-20-B utan något köpt med pris finns inga veckor att visa", () => {
  expect(weekCosts([], wednesday)).toEqual([]);
  expect(weekCosts([bought("2020-12-13", 1000)], wednesday)).toEqual([]);
});

test("BR-20-B det som inte är mat räknas inte", () => {
  const costs = weekCosts([bought("2021-01-04", 20), bought("2021-01-04", 25, "tandkräm"), bought("2020-12-28", 90, "blöjor strl 4")], wednesday);
  expect(costs.map(({ kronor }) => kronor)).toEqual([20]);
});
