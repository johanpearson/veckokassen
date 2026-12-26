import { expect, test } from "vitest";
import { lunchboxesTexts } from "./lunchboxes.texts";

test("BR-3-B säger hur många lådor som saknar rätt, och vad man kan göra", () => {
  expect(lunchboxesTexts.withoutDish(4, [])).toBe("4 matlådor saknar rätt. Välj först recept till veckan.");
  expect(lunchboxesTexts.withoutDish(1, [{ id: "lax", isSuitable: false, chosen: 0 }])).toBe("1 matlåda saknar rätt. Öppna Matlådor och välj en.");
});
