import { expect, test } from "vitest";
import type { Member } from "./family";
import { familyTexts } from "./family.texts";

const member = (ageGroup: Member["ageGroup"], name: string | null = null): Member => ({ id: "", name, ageGroup, accountId: null, isOwner: false });

test.each([
  ["Alex", [member("adult", "Alex")]],
  ["Alex, Vuxen 2 och ett barn", [member("adult", "Alex"), member("adult"), member("child_1_3")]],
  ["Vuxen 1, Sam och 2 barn", [member("adult"), member("child_10_17", "Sam"), member("child_4_9"), member("child_1_3")]],
])("BR-20-B överst står det vilka som är med: %s", (text, members) => {
  expect(familyTexts.everyone(members)).toBe(text);
});
