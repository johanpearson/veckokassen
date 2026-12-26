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
