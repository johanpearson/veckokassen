import { expect, test } from "vitest";
import { planTexts } from "./plan.texts";

test.each([
  [1, "Sju dagar att planera."],
  [3, "Fem dagar är kvar, onsdag till söndag."],
  [6, "Två dagar är kvar, lördag till söndag."],
  [7, "En dag är kvar, söndag."],
])("BR-15-C från dag %i står det %s", (firstDay, text) => {
  expect(planTexts.daysLeft(firstDay)).toBe(text);
});

const plan = { adults: 2, children: ["child_1_3"], dinners: 5, lunchboxes: 4, fisk: 2, vego: 2, kyckling: null, nöt: 1, fläsk: null, snabb: true, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 900, dearerWeekend: false, useUp: [] } as const;

test.each([
  [plan, "2 vuxna, 1 barn, 5 middagar och 4 matlådor. Gånger i veckan: fisk 2, vego 2, nöt 1. Gärna snabbt."],
  [{ ...plan, adults: 1, children: [], dinners: 1, lunchboxes: 1, fisk: 0, vego: null, nöt: null, matlåda: true, priceLevel: "cheapest" }, "1 vuxen, 1 middag och 1 matlåda. Gånger i veckan: fisk 0. Gärna snabbt, bra matlåda. Så billigt som möjligt."],
  [{ ...plan, children: [], lunchboxes: 0, fisk: null, vego: null, nöt: null, snabb: false, priceLevel: "budget", budget: 1200 }, "2 vuxna och 5 middagar. Budget 1 200 kr."],
  [{ ...plan, children: [], lunchboxes: 0, fisk: null, vego: null, nöt: null, kalorisnål: true, proteinrik: true, fiberrik: true }, "2 vuxna och 5 middagar. Gärna snabbt, kalorisnålt, proteinrikt, fiberrikt."],
  [{ ...plan, atLeast: ["vego", "kyckling"], snabb: false }, "2 vuxna, 1 barn, 5 middagar och 4 matlådor. Gånger i veckan: fisk 2, vego minst 2, nöt 1."],
  [{ ...plan, children: [], lunchboxes: 0, fisk: null, vego: null, nöt: null, snabb: false, priceLevel: "budget", budget: 1200, dearerWeekend: true }, "2 vuxna och 5 middagar. Budget 1 200 kr. En rätt på helgen får vara dyrare."],
  [{ ...plan, children: [], lunchboxes: 0, fisk: null, vego: null, nöt: null, snabb: false, dearerWeekend: true }, "2 vuxna och 5 middagar."],
] as const)("BR-1-A, BR-1-D, BR-5-D valen sammanfattas kort %#", (choices, text) => {
  expect(planTexts.summary(choices).replaceAll(/\s/gu, " ")).toBe(text);
});

test.each([
  ["Färre vego, eftersom tre dagar är kvar.", { ...plan, vego: 1 }, 5],
  ["Färre fisk och vego, eftersom en dag är kvar.", { ...plan, fisk: 1, vego: null }, 7],
  ["", plan, 3],
] as const)("BR-1-B, BR-15-C Planera säger varför det blir färre av en mattyp: %s", (text, left, firstDay) => {
  expect(planTexts.fewer({ plan, left, firstDay })).toBe(text);
});
