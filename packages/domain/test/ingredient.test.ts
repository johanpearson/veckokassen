import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parseIngredient } from "../src/index";

/** The same notation as the files with rows: "1 dl grädde | mjölk" is one of them, "- salt + peppar" is both without an amount. */
function show(row: string): string {
  const parsed = parseIngredient(row);
  if (!parsed.confident) return "osäker";
  const { quantity, items, pick } = parsed;
  return `${quantity ? `${quantity.amount} ${quantity.unit}` : "-"} ${items.join(pick === "one" ? " | " : " + ")}`;
}

function measure(file: string) {
  const text = readFileSync(new URL(file, import.meta.url), "utf8");
  const rows = text.trimEnd().split("\n").map((line) => {
    const [row = "", answer = ""] = line.split(" => ");
    return { row, answer, got: show(row) };
  });
  const wrong = rows.filter(({ answer, got }) => got !== answer);
  return { total: rows.length, right: rows.length - wrong.length, wrongUnmarked: wrong.filter(({ got }) => got !== "osäker"), unsure: wrong.length };
}

const built = measure("ingredient-rows.txt");
const heldOut = measure("ingredient-rows-held-out.txt");

test("BR-11-D minst 95 procent av alla rader är rätt", () => {
  expect([built.total, heldOut.total]).toEqual([400, 50]);
  expect((built.right + heldOut.right) / 450).toBeGreaterThanOrEqual(0.95);
});

test("BR-11-D minst 95 procent av de undanhållna raderna är rätt", () => {
  expect(heldOut.right / heldOut.total).toBeGreaterThanOrEqual(0.95);
});

test("BR-11-D ingen rad är fel utan att vara märkt", () => {
  expect(built.wrongUnmarked).toEqual([]);
  // Only the number: seeing the rows would turn them into rows to build against.
  expect(heldOut.wrongUnmarked.length).toBe(0);
});

test.each([
  ["vagt mått", "en rejäl näve bladpersilja"],
  ["vagt mått", "1 klick smör"],
  ["vagt mått", "några blad basilika"],
  ["okänt mått", "2 koppar ris"],
  ["två mängder", "1 msk smör + 1 msk olja"],
  ["två mängder", "2 x 400 g krossade tomater"],
  ["två mängder", "1 dl grädde eller 2 dl mjölk"],
  ["mellanslag i talet", "1 000 g potatis"],
  ["punkt för tusental", "1.000 g kött"],
  ["okänd förkortning", "1 brk tomater"],
  ["mängd per person", "1 dl grädde/person"],
  ["kanske en vara till", "1 dl nötter, hackade mandlar"],
  ["mängden sist", "potatis 800 g"],
  ["baklänges intervall", "4-3 potatisar"],
  ["noll", "0 dl mjölk"],
  ["delat med noll", "1/0 dl mjölk"],
  ["mängd för två varor", "2 dl persilja och dill"],
  ["avhugget ord", "400 g nöt- eller blandfärs"],
  ["avhugget ord", "2 dl kycklingbuljong eller -fond"],
  ["okänt ord före eller", "400 g gravad eller rökt lax"],
  ["egenskaper, inte varor", "grillad och strimlad kyckling till servering"],
  ["okänd vara", "1 dl basilika eller liknande"],
  ["rubrik", "Till såsen:"],
  ["rubrik", "Dressing"],
  ["rubrik", "Till servering"],
  ["vara utan mängd", "Kycklingfilé"],
  ["kanske en vara till", "2 dl persilja, dill"],
  ["kanske två varor till", "2 dl persilja, dill och basilika"],
  ["mängd i en kommentar", "2 dl müsli, med 3 msk mandel"],
  ["bara en mängd", "2 dl"],
  ["tom rad", "  "],
])("BR-11-D märker %s: %s", (_why, row) => {
  expect(parseIngredient(row)).toEqual({ confident: false, original: row });
});

test.each([
  ["1 dl pesto (innehåller nötter)", "innehåller nötter"],
  ["2 dl müsli, med mandel", "med mandel"],
  ["2 zucchini, skurna på längden", "skurna på längden"],
  ["2 dl nötter, gärna jordnötter", "gärna jordnötter"],
  ["2 dl riven ost, t.ex. prästost", "t.ex. prästost"],
])("SYN-3-A en kommentar som kan nämna en allergen följer med: %s", (row, note) => {
  expect(parseIngredient(row)).toMatchObject({ confident: true, notes: [note] });
});

test("SYN-3-A tillagning och storlek är inga kommentarer att läsa", () => {
  expect(parseIngredient("1 burk bönor (400 g), avrunna")).toMatchObject({ confident: true, notes: [] });
});

test("SYN-3-A alternativ behåller alla varor", () => {
  expect(parseIngredient("50 g Smör eller margarin")).toEqual({
    confident: true,
    original: "50 g Smör eller margarin",
    items: ["smör", "margarin"],
    pick: "one",
    notes: [],
    quantity: { amount: 50, unit: "g" },
  });
});

test("BR-11-D osynliga tecken från webbsidor stör inte", () => {
  expect(show("2\u00A0msk\u00A0raps\u00ADolja")).toBe("2 msk rapsolja");
  expect(show("2 dl cre\u0300me fraiche")).toBe("2 dl crème fraiche");
});

test("BR-11-D krossade klyftor är vitlök", () => {
  expect(show("2 krossade vitlöksklyftor")).toBe("2 klyfta vitlök");
});

test("BR-11-D konserverad vara behåller ordet som säger vilken den är", () => {
  expect(show("1 burk hackade tomater")).toBe("1 burk hackade tomater");
});
