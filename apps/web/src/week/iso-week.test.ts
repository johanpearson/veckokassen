import { expect, test } from "vitest";
import { firstDayToPlan, nextWeekAfter, weekBefore, weekOf, weekToPlan, weeksBefore } from "./iso-week";

// Local time, as on the phone. The weeks are from a Swedish calendar.
test.each([
  ["måndag i en vanlig vecka", new Date(2026, 11, 21), "2026-W52"],
  ["söndag samma vecka, sent på kvällen", new Date(2026, 11, 27, 23, 59), "2026-W52"],
  ["ett år med 53 veckor", new Date(2026, 11, 31), "2026-W53"],
  ["nyårsdagen hör till förra årets sista vecka", new Date(2027, 0, 1), "2026-W53"],
  ["söndag den 3 januari", new Date(2027, 0, 3), "2026-W53"],
  ["måndag den 4 januari", new Date(2027, 0, 4, 0, 1), "2027-W01"],
  ["sista dagarna i december hör till nästa år", new Date(2024, 11, 30), "2025-W01"],
  ["ett år med 52 veckor", new Date(2023, 0, 1), "2022-W52"],
  ["efter skottdagen", new Date(2028, 2, 1), "2028-W09"],
])("BR-2-B rätt vecka: %s", (_name, date, week) => {
  expect(weekOf(date)).toBe(week);
});

test.each([
  [new Date(2026, 11, 24), "2026-W53"],
  [new Date(2027, 0, 1), "2027-W01"],
  // The clocks change on 28 March 2027.
  [new Date(2027, 2, 27, 23, 30), "2027-W13"],
])("BR-2-B nästa vecka efter %s är %s", (date, week) => {
  expect(nextWeekAfter(date)).toBe(week);
});

test.each([
  ["2027-W02", "2027-W01"],
  ["2027-W01", "2026-W53"],
  ["2026-W53", "2026-W52"],
  ["2025-W01", "2024-W52"],
])("BR-2-A veckan före %s är %s", (week, before) => {
  expect(weekBefore(week)).toBe(before);
});

test("BR-5-C de fyra veckorna före går över nyår, den senaste först", () => {
  expect(weeksBefore("2027-W02", 4)).toEqual(["2027-W01", "2026-W53", "2026-W52", "2026-W51"]);
});

test.each([
  [new Date(2027, 0, 1), "2026-W53"],
  [new Date(2027, 0, 2), "2027-W01"],
  [new Date(2027, 0, 3, 23, 30), "2027-W01"],
  [new Date(2027, 0, 4), "2027-W01"],
])("BR-15-C förvald vecka %s är %s", (date, week) => {
  expect(weekToPlan(date)).toBe(week);
});

test("BR-15-C den här veckan planeras från i dag, andra veckor från måndag", () => {
  const sunday = new Date(2027, 0, 3, 23, 30);
  expect(firstDayToPlan({ week: "2026-W53", today: sunday })).toBe(7);
  expect(firstDayToPlan({ week: "2026-W53", today: new Date(2026, 11, 30) })).toBe(3);
  expect(firstDayToPlan({ week: "2027-W01", today: sunday })).toBe(1);
});
