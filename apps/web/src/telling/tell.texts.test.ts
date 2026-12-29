import { expect, test } from "vitest";
import { longestNotice, tellTexts } from "./tell.texts";

const wares = (count: number) => Array.from({ length: count }, (_, index) => ({ text: `vara nummer ${index + 10}` }));
const notice = (added: readonly string[], removed: readonly string[]) => tellTexts.notice({ added: added.map((text) => ({ text })), removed: removed.map((text) => ({ text })) });

test("BR-22-B texten har det som är nytt och borttaget", () => {
  expect(notice(["mjölk", "kaffe"], ["ost"])).toBe("Nytt: mjölk, kaffe. Borttaget: ost.");
  expect(notice(["mjölk"], [])).toBe("Nytt: mjölk.");
  expect(notice([], ["ost"])).toBe("Borttaget: ost.");
});

test("BR-22-A utan egna ändringar står det att listan är uppdaterad", () => {
  expect(notice([], [])).toBe("Inköpslistan är uppdaterad.");
});

test("BR-22-B är ändringarna för många för en notis står det hur många till det är", () => {
  const text = tellTexts.notice({ added: wares(30), removed: wares(5) });
  expect(text.length).toBeLessThanOrEqual(longestNotice);
  // 300 characters have room for 17 of "vara nummer 10, " and the end.
  expect(text).toMatch(/^Nytt: vara nummer 10, .*, vara nummer 26\. Och 18 ändringar till\.$/);
  expect(notice(["a".repeat(200)], ["b".repeat(200)])).toBe(`Nytt: ${"a".repeat(200)}. Och 1 ändring till.`);
});

test("BR-22-E appen säger vilka som fick notisen och vilka som inte fick den", () => {
  expect(tellTexts.told(["Anna", "Bo"], [])).toBe("Notisen gick till Anna och Bo.");
  expect(tellTexts.told(["Anna"], ["Bo", "Vuxen 3"])).toBe("Notisen gick till Anna. Bo och Vuxen 3 fick den inte.");
});
