import { expect, test } from "vitest";
import { headingsIn } from "../src/index.ts";

const headings = (...rows: string[]) => {
  const areHeadings = headingsIn(rows);
  return rows.filter((_, index) => areHeadings[index]);
};

test("BR-11-D en underrubrik är ingen osäker vara", () => {
  expect(headings("2 lökar", "salt", "Tomatsalsa", "4 tomater", "Till servering", "gräddfil", "Sås och tillbehör:", "1 dl yoghurt")).toEqual(["Tomatsalsa", "Till servering", "Sås och tillbehör:"]);
});

test("BR-11-D två underrubriker i rad är båda underrubriker", () => {
  expect(headings("salt", "Tillbehör", "Tomatsalsa", "4 tomater")).toEqual(["Tillbehör", "Tomatsalsa"]);
});

test.each([
  ["står sist, eftersom en rubrik har något under sig", ["salt", "Tomatsalsa"]],
  ["är en råvara, som någon kan vara allergisk mot", ["salt", "Kycklingfilé", "2 lökar"]],
  ["är en råvara, som någon kan vara allergisk mot", ["salt", "Rostade cashewnötter", "2 lökar"]],
  ["är en råvara, som någon kan vara allergisk mot", ["salt", "Räkor", "2 lökar"]],
  ["står på en sajt som skriver alla varor med stor bokstav", ["Salt", "Tomatsalsa", "2 lökar", "dill"]],
  ["står i ett recept där inget visar hur sajten skriver varor", ["2 lökar", "Tomatsalsa", "4 tomater"]],
  ["har liten bokstav", ["salt", "tomatsalsa", "4 tomater"]],
  ["har en mängd", ["salt", "Tomatsalsa 2 dl", "4 tomater"]],
  ["räknar upp varor", ["salt", "Tomatsalsa, nachos", "4 tomater"]],
  ["räknar upp varor", ["salt", "Tahini (sesam)", "4 tomater"]],
  ["är lång", ["salt", "Det du råkar ha hemma just nu", "4 tomater"]],
])("BR-11-D en rad är ingen underrubrik om den %s", (_, rows) => {
  expect(headings(...rows)).toEqual([]);
});
