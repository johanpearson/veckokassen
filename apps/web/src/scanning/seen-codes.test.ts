import { expect, test } from "vitest";
import { seenCodes } from "./seen-codes";

const [milk, rice] = ["7310000000017", "7310000000024"];
const nothing = (pictures: number) => Array.from({ length: pictures }, (): string[] => []);

test("BR-17-A en kod som ligger kvar framför kameran räknas en gång, även när några bilder missar den", () => {
  const newIn = seenCodes();
  expect([[milk], [milk], ...nothing(9), [milk]].map(newIn).filter(Boolean)).toEqual([milk]);
});

test("BR-17-A en kod som har varit borta räknas igen", () => {
  const newIn = seenCodes();
  expect([[milk], ...nothing(10), [milk]].map(newIn).filter(Boolean)).toEqual([milk, milk]);
});

test("BR-17-A två koder i samma bild räknas var sin gång", () => {
  const newIn = seenCodes();
  expect([[milk, rice], [rice, milk], [milk, rice], [rice]].map(newIn)).toEqual([milk, rice, undefined, undefined]);
});
