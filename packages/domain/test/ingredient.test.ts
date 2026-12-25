import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parseIngredient } from "../src/index.ts";

/** The same notation as the files with rows: "1 dl grädde | mjölk" is one of them, "- salt + peppar" is both without an amount. */
function show(row: string): string {
  const parsed = parseIngredient(row);
  if (!parsed.confident) return "osäker";
  const { quantity, items, pick } = parsed;
  return `${quantity ? `${quantity.amount} ${quantity.unit}` : "-"} ${items.join(pick === "one" ? " | " : " + ")}`;
}

function measure(file: string) {
  return measureRows(readFileSync(new URL(file, import.meta.url), "utf8").trimEnd().split("\n"));
}

function measureRows(lines: readonly string[]) {
  const rows = lines.map((line) => {
    const [row = "", answer = ""] = line.split(" => ");
    return { row, answer, got: show(row) };
  });
  const wrong = rows.filter(({ answer, got }) => got !== answer);
  return { rows, total: rows.length, right: rows.length - wrong.length, wrongUnmarked: wrong.filter(({ got }) => got !== "osäker"), unsure: wrong.length };
}

const built = measure("ingredient-rows.txt");
const heldOut = measure("ingredient-rows-held-out.txt");

/** The files have whole recipes, with a heading for each one and a blank line between them. */
function measureRecipes(file: string) {
  const text = readFileSync(new URL(file, import.meta.url), "utf8");
  const recipes = text.trimEnd().split("\n\n").map((recipe) => measureRows(recipe.split("\n").slice(1)));
  return { total: recipes.length, clear: recipes.filter(({ rows }) => rows.every(({ got }) => got !== "osäker")).length, wrongUnmarked: recipes.flatMap(({ wrongUnmarked }) => wrongUnmarked) };
}

const builtRecipes = measureRecipes("recipe-rows.txt");
const heldOutRecipes = measureRecipes("recipe-rows-held-out.txt");

test("BR-11-D minst 80 procent av hela recept har ingen osäker rad", () => {
  expect([builtRecipes.total, heldOutRecipes.total]).toEqual([20, 10]);
  expect((builtRecipes.clear + heldOutRecipes.clear) / 30).toBeGreaterThanOrEqual(0.8);
  expect(heldOutRecipes.clear / heldOutRecipes.total).toBeGreaterThanOrEqual(0.8);
});

test("BR-11-D minst 95 procent av alla rader är rätt", () => {
  expect([built.total, heldOut.total]).toEqual([400, 50]);
  expect((built.right + heldOut.right) / 450).toBeGreaterThanOrEqual(0.95);
});

test("BR-11-D minst 95 procent av de undanhållna raderna är rätt", () => {
  expect(heldOut.right / heldOut.total).toBeGreaterThanOrEqual(0.95);
});

test("BR-11-D ingen rad är fel utan att vara märkt", () => {
  expect([...built.wrongUnmarked, ...builtRecipes.wrongUnmarked]).toEqual([]);
  // Only the number: seeing the rows would turn them into rows to build against.
  expect(heldOut.wrongUnmarked.length + heldOutRecipes.wrongUnmarked.length).toBe(0);
});

test.each([
  ["vagt mått", "en rejäl näve bladpersilja"],
  ["vagt mått", "1 klick smör"],
  ["vagt mått", "några blad basilika"],
  ["okänt mått", "2 koppar ris"],
  ["två mängder", "1 msk smör + 1 msk olja"],
  ["två mängder", "2 x 400 g krossade tomater"],
  ["mellanslag i talet", "1 000 g potatis"],
  ["punkt för tusental", "1.000 g kött"],
  ["okänd förkortning", "1 brk tomater"],
  ["mängd per person", "1 dl grädde/person"],
  ["kanske en vara till", "1 dl nötter, hackade mandlar"],
  ["avhugget ord", "2 dl jord/hasselnötter"],
  ["avhugget ord", "2 dl jord eller hasselnötter"],
  ["avhugget ord", "4 lax/torskfiléer"],
  ["avhugget ord", "500 g nöt/fläskfärs"],
  ["avhugget ord", "2 dl soja/havregrädde"],
  ["tappat mellanslag i bråk", "11/2 dl mjölk"],
  ["oändlig mängd", "1-1/0 dl mjölk"],
  ["tal i ord", "en kvarts gurka"],
  ["okänt mått", "1 lit mjölk"],
  ["okänt mått", "2 deci mjölk"],
  ["okänt mått", "2 pack bacon"],
  ["okänt mått", "1 bägare gräddfil"],
  ["okänt mått", "1 knivsudd saffran"],
  ["okänt mått", "1 låda med ägg"],
  ["inte en vara", "4 pers"],
  ["inte en vara", "200 grader varm ugn"],
  ["inte en vara", "30 min i ugn"],
  ["okänt ord för eller", "1 msk smör el olja"],
  ["okänt ord för eller", "1 msk smör alternativt olja"],
  ["okänt ord för eller", "2 dl grädde mjölk"],
  ["okänt ord för eller", "2 dl mjölk/pers"],
  ["oklart vad som hör ihop", "1 dl hela eller hackade mandlar"],
  ["oklart vad som hör ihop", "500 g benfri rökt eller gravad lax"],
  ["oklart vad som hör ihop", "1 tsk torkad röd eller grön chili"],
  ["oklart vad som hör ihop", "1 röd eller gul paprika eller tomat"],
  ["oklart vad som hör ihop", "1 msk färsk timjan (eller torkad)"],
  ["avhugget ord", "2 dl grädde eller jord/hasselnötter"],
  ["avhugget ord", "2 dl grädde (eller ko/getmjölk)"],
  ["avhugget ord", "2 dl soja/risdryck"],
  ["avhugget ord", "2 dl ris/havremjölk"],
  ["avhugget ord", "2 dl vete/korngryn"],
  ["avhugget ord", "300 g torsk/laxrygg"],
  ["avhugget ord", "4 torsk/laxbitar"],
  ["avhugget ord i en kommentar", "2 dl nötter (jord/hassel)"],
  ["oklart vad som hör ihop", "2 dl müsli med nötter eller frön"],
  ["oklart vad som hör ihop", "1 burk tonfisk i olja eller vatten"],
  ["okänt mått", "1 färsk bägare gräddfil"],
  ["okänt mått", "1 stekt sats köttbullar"],
  ["inte en vara", "2 timmar"],
  ["inte en vara", "4 vuxna"],
  ["inte en vara", "2 omgångar"],
  ["inte en vara", "2 pajformar"],
  ["inte en vara", "2 dl hel"],
  ["mängden sist", "potatis 800 g"],
  ["baklänges intervall", "4-3 potatisar"],
  ["noll", "0 dl mjölk"],
  ["delat med noll", "1/0 dl mjölk"],
  ["mängd för två varor", "2 dl persilja och dill"],
  ["avhugget ord", "2 msk smör- eller rapsolja"],
  ["okänt ord före eller", "1 rökt (eller 2 gravade)"],
  ["oklart vad som hör ihop", "1 röd eller 2 gula paprikor"],
  ["kanske en rubrik", "Topping (valfritt)"],
  ["inte en vara", "2 mogna"],
  ["inte en vara", "tillbehör (valfritt)"],
  ["inte en vara", "servering (valfritt)"],
  ["inte en vara", "något gott (valfritt)"],
  ["inte en vara", "2 bitar av den rökta laxen"],
  ["inte en vara", "1 bit av marinaden"],
  ["kanske två varor till", "2 dl Arla Köket® Crème fraiche naturell, salt & peppar"],
  ["kanske två varor", "2 msk smör- & rapsoljamargarin"],
  ["två antal", "1 lök (3 st)"],
  ["kanske två varor till", "2 dl crème fraiche dragon, citron & vitlök"],
  ["avhugget ord", "2 dl hassel- eller jordnötssmör"],
  ["avhugget ord", "2 dl kycklingbuljong eller -fond"],
  ["okänt ord före eller", "400 g gravad eller rökt lax"],
  ["egenskaper, inte varor", "grillad och strimlad kyckling till servering"],
  ["okänd vara", "1 dl basilika eller liknande"],
  ["rubrik", "Till såsen:"],
  ["rubrik", "Dressing"],
  ["rubrik", "Till servering"],
  ["vara utan mängd", "Kycklingfilé"],
  ["vara utan mängd", "kycklingfilé"],
  ["kanske en rubrik", "Pesto"],
  ["kanske en rubrik", "\u200BPesto"],
  ["kanske en rubrik", "Ev. tillbehör"],
  ["kanske en rubrik", "Fyllning (till servering)"],
  ["kanske två varor", "marmelad bröd"],
  ["kanske två varor", "sallad tzatziki"],
  ["kanske två varor", "choklad majonnäs"],
  ["mängden står i ord", "basilika (två krukor)"],
  ["mängden står i ord", "pesto (en burk)"],
  ["avhugget ord", "2 msk vit- eller rödvinsvinäger"],
  ["avhugget ord", "1 dl mandel- eller hasselnötter"],
  ["avhugget ord", "2 msk majonnäs- eller rapsolja"],
  ["kanske en rubrik", "Sallad"],
  ["kanske en rubrik", "Tzatziki"],
  ["kanske en rubrik", "Aioli"],
  ["kanske en rubrik", "Hamburgerbröd"],
  ["kanske kvar sedan mängden försvann", "ris"],
  ["mängden gäller något annat", "2 lökar (3 lökar motsvarar 300 g)"],
  ["mängden gäller något annat", "2 lökar (2 lökar motsvarar 1 purjolök)"],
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

test("SYN-3-A ett alternativ med egen mängd följer med som kommentar, eftersom mängden gäller den första varan", () => {
  expect(show("1 dl grädde eller 2 dl mjölk")).toBe("1 dl grädde");
  expect(parseIngredient("1 dl grädde eller 2 dl mjölk")).toMatchObject({ confident: true, notes: ["eller 2 dl mjölk"] });
  expect(parseIngredient("1 fänkål (eller 1 knippa dill för 4 port)")).toMatchObject({ items: ["fänkål"], notes: ["eller 1 knippa dill"] });
  expect(show("1 gul lök (eller 1 rödlök)")).toBe("1 st gul lök | rödlök");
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

test.each([
  ["2 krossade vitlöksklyftor", "2 klyfta vitlök"],
  ["2 vitlöksklyftor finhackade", "2 klyfta vitlök"],
  ["3 st vitlöksklyftor", "3 klyfta vitlök"],
  ["3 st stora vitlöksklyftor", "3 klyfta vitlök"],
  ["femton tomater till garnering", "15 st tomater"],
  ["tio tomater till garnering", "10 st tomater"],
  ["fem-sex tomater", "6 st tomater"],
  ["4 fläskkotletter med ben", "4 st fläskkotletter med ben"],
  ["500 g räkor skalade", "500 g räkor"],
  ["4 tomater skurna i klyftor", "4 st tomater"],
  ["2 dl saft", "2 dl saft"],
  ["kokt jasminris", "- kokt jasminris"],
  ["kokt pasta eller ris", "- kokt pasta | ris"],
  ["bulgur, att servera till", "- bulgur"],
  ["Färsk basilika", "- färsk basilika"],
  ["hackad persilja", "- persilja"],
  ["väl hackad dill", "- dill"],
  ["eventuellt dragon", "- dragon"],
  ["1 apelsin, zesten av", "1 st apelsin"],
  ["osaltat smör", "- osaltat smör"],
  ["riven parmesan", "- parmesan"],
  ["rostade sesamfrön", "- rostade sesamfrön"],
  ["Gräddfil", "- gräddfil"],
  ["Naanbröd", "- naanbröd"],
  ["vitlöksbröd (se tips nedan)", "- vitlöksbröd"],
  ["pesto", "- pesto"],
  ["grönsallad", "- grönsallad"],
  ["tzatziki", "- tzatziki"],
  ["chilimajonnäs", "- chilimajonnäs"],
  ["mild olja (till stekning)", "- mild olja"],
  ["ev färsk mynta (att strö över)", "- färsk mynta"],
  ["1 citron, saften av", "1 st citron"],
  ["2 bitar av torsk", "2 bit torsk"],
  ["3 dl ris (för 4 port)", "3 dl ris"],
  ["400 g blandfärs (högst 12 % fett)", "400 g blandfärs"],
  ["100 g mogen ost", "100 g mogen ost"],
  ["2 mogna tomater", "2 st tomater"],
  ["chili crisp", "- chili crisp"],
  ["citronklyftor", "- citronklyftor"],
  ["2 apelsiner, juicen av", "2 st apelsiner"],
  ["4 stora lökar (4 stora lökar motsvarar ca 500 g)", "4 st lökar"],
  ["3 dl torkad pasta (3 dl motsvarar ca 120 g)", "3 dl torkad pasta"],
  ["250 g ris- eller äggnudlar", "250 g risnudlar | äggnudlar"],
  ["400 g nöt- eller blandfärs", "400 g nötfärs | blandfärs"],
  ["2 dl panko eller ströbröd", "2 dl panko | ströbröd"],
  ["1 msk honung (eller strösocker)", "1 msk honung | strösocker"],
  ["1 grönsaksbuljongtärning eller motsvarande mängd grönsaksfond", "1 st grönsaksbuljongtärning | grönsaksfond"],
  ["2 tärningar hönsbuljong", "2 st hönsbuljongtärning"],
  ["5 dl Arla Ko® Mellanmjölk", "5 dl mellanmjölk"],
  ["2 dl Påhittad®havredryck", "2 dl påhittad havredryck"],
])("BR-11-D läser %s", (row, answer) => expect(show(row)).toBe(answer));

test("BR-11-D konserverad vara behåller ordet som säger vilken den är", () => {
  expect(show("1 burk hackade tomater")).toBe("1 burk hackade tomater");
});

test("BR-11-D en mängd efter varan tappas inte bort", () => {
  expect(parseIngredient("smör, 100 g")).toEqual({ confident: false, original: "smör, 100 g" });
});

test("BR-11-D en mycket lång rad tar inte lång tid", () => {
  const start = performance.now();
  parseIngredient(`2 dl ${"a".repeat(200_000)}`);
  expect(performance.now() - start).toBeLessThan(1000);
});
