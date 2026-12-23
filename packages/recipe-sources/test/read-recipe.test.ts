import { expect, test } from "vitest";
import { type PageRecipe, readRecipe } from "../src/index.ts";

const written = {
  "@context": "https://schema.org",
  "@type": "Recipe",
  name: "Blå linsgryta",
  recipeIngredient: ["2 dl röda linser", "½ dl grädde"],
  totalTime: "PT40M",
  recipeYield: "4 portioner",
};
const read: PageRecipe = { title: "Blå linsgryta", ingredients: ["2 dl röda linser", "½ dl grädde"], minutes: 40, servings: 4 };

const script = (json: string) => `<script type="application/ld+json">${json}</script>`;
const page = (...blocks: object[]) => `<!doctype html><title>Påhittad</title>${blocks.map((block) => script(JSON.stringify(block))).join("")}<h1>Gryta</h1>`;

test.each<[string, string]>([
  ["ett block", page(written)],
  ["@graph", page({ "@graph": [{ "@type": "WebSite", name: "Sajten" }, written] })],
  ["flera block", page({ "@type": "BreadcrumbList" }, written)],
  ["en lista", script(JSON.stringify([{ "@type": "Organization" }, written]))],
  ["receptet som sidans huvudsak", page({ "@type": "WebPage", mainEntity: written })],
  ["flera typer", page({ ...written, "@type": ["Recipe", "NewsArticle"] })],
  ["typen som adress", page({ ...written, "@type": "http://schema.org/Recipe" })],
  ["typen med förkortning", page({ ...written, "@type": "schema:Recipe" })],
  ["ett block i en HTML-kommentar", script(`<!-- ${JSON.stringify(written)}; -->`)],
  ["ett trasigt block före", script('{"@type":"Recipe",') + page(written)],
  ["radbrytning mitt i en text", script(JSON.stringify({ ...written, description: "En #rad" }).replace("#", "\n"))],
  ["taggen med plustecknet som HTML-tecken, hexadecimalt", page(written).replace("ld+json", "ld&#x2B;json")],
  ["taggen med plustecknet som HTML-tecken, decimalt", page(written).replace("ld+json", "ld&#43;json")],
  ["taggen med versaler och enkla citattecken", `İ<SCRIPT id=x TYPE='application/ld+json'>${JSON.stringify(written)}</SCRIPT>`],
])("BR-11-B läser receptet ur %s", (_, html) => expect(readRecipe(html)).toEqual(read));

test.each<[string, string]>([
  ["utan receptdata", page()],
  ["med trasig JSON", script('{"@type":"Recipe","name":"Trasig",')],
  ["med ett recept utan ingredienser", page({ ...written, recipeIngredient: [] })],
  ["med ett block som aldrig slutar", '<script type="application/ld+json">{'],
])("BR-11-B ger inget recept ur en sida %s", (_, html) => expect(readRecipe(html)).toBeUndefined());

test.each<[string, object, Partial<PageRecipe>]>([
  ["ingen tid", { totalTime: undefined }, { minutes: null }],
  ["tiden noll", { totalTime: "PT0M" }, { minutes: null }],
  ["timmar och minuter", { totalTime: "PT1H30M" }, { minutes: 90 }],
  ["alla delar av en tid", { totalTime: "P0Y0M1DT0H35M0.000S" }, { minutes: 1475 }],
  ["förberedelse och tillagning", { totalTime: undefined, prepTime: "PT10M", cookTime: "PT1H" }, { minutes: 70 }],
  ["tillagning noll", { totalTime: undefined, prepTime: "PT10M", cookTime: "PT0M" }, { minutes: 10 }],
  ["tiden som lista", { totalTime: ["PT40M"] }, { minutes: 40 }],
  ["bara förberedelse", { totalTime: undefined, prepTime: "PT10M" }, { minutes: null }],
  ["inga portioner", { recipeYield: undefined }, { servings: null }],
  ["portioner i ord", { recipeYield: "fyra" }, { servings: null }],
  ["antal bitar", { recipeYield: "12 bullar" }, { servings: null }],
  ["antal bitar som också står som tal", { recipeYield: ["12", "12 bullar"] }, { servings: null }],
  ["ord som liknar portioner", { recipeYield: "24 portionsbitar" }, { servings: null }],
  ["ord som liknar personer", { recipeYield: "12 persikor" }, { servings: null }],
  ["en och en halv portion", { recipeYield: "1,5 portioner" }, { servings: null }],
  ["ett spann i ord", { recipeYield: "4 till 6 portioner" }, { servings: 4 }],
  ["ett spann med snedstreck", { recipeYield: "4/6 port." }, { servings: 4 }],
  ["ett tal och portioner", { recipeYield: ["4", "4 portioner"] }, { servings: 4 }],
  ["ett tal", { recipeYield: 6 }, { servings: 6 }],
  ["ett spann", { recipeYield: "4-6 portioner" }, { servings: 4 }],
  ["portioner i en mening", { recipeYield: "Räcker till 4 personer" }, { servings: 4 }],
  ["portioner efter något annat", { recipeYield: ["en form", "4 portioner"] }, { servings: 4 }],
  ["ingen titel", { name: undefined }, { title: null }],
])("BR-11-B hittar aldrig på ett fält: %s", (_, change, expected) => {
  expect(readRecipe(page({ ...written, ...change }))).toEqual({ ...read, ...expected });
});

test("BR-11-B läser HTML-tecken i titel och ingredienser", () => {
  const html = page({ ...written, name: "R&ouml;d gryta &amp; ris", recipeIngredient: ["&frac12; dl <b>gr&#228;dde</b>", "&#xBD; dl vatten", "&okand; salt", "&toString; peppar", "3 dl fra&icirc;che"] });
  expect(readRecipe(html)).toMatchObject({ title: "Röd gryta & ris", ingredients: ["½ dl grädde", "½ dl vatten", "&okand; salt", "&toString; peppar", "3 dl fraîche"] });
});

test("BR-11-B läser ingredienser som står i en enda text", () => {
  expect(readRecipe(page({ ...written, recipeIngredient: "2 dl röda linser\n½ dl grädde" }))).toEqual(read);
});

test.each<[string, unknown[], string[]]>([
  ["ett objekt med namn", [{ "@type": "HowToSupply", name: "1 dl jordnötter" }], ["1 dl jordnötter"]],
  ["en lista i listan", [["1 dl jordnötter", ["2 ägg"]]], ["1 dl jordnötter", "2 ägg"]],
  ["flera rader i en text", ["1 dl jordnötter<br>2 ägg<BR />1 lök"], ["1 dl jordnötter", "2 ägg", "1 lök"]],
  ["ett okänt objekt", [{ food: "jordnötter" }], ['{"food":"jordnötter"}']],
])("SYN-3-A ingen ingrediens försvinner när den står som %s", (_, rows, expected) => {
  const recipe = readRecipe(page({ ...written, recipeIngredient: ["2 dl mjölk", ...rows] }));
  expect(recipe?.ingredients).toEqual(["2 dl mjölk", ...expected]);
});

const size = 2_000_000;
test.each<[string, string]>([
  ["öppna taggar", "<script ".repeat(size / 8)],
  ["öppna block", '<script type="application/ld+json">'.repeat(size / 35)],
  ["djup JSON", script("[".repeat(size))],
  ["djupt kapslade delar", script('{"@graph":'.repeat(5000) + "1" + "}".repeat(5000))],
  ["tecken som liknar taggar", page({ ...written, name: "<".repeat(size) })],
  ["tecken som liknar HTML-tecken", page({ ...written, name: "&#".repeat(size / 2) })],
  ["mellanslag", page({ ...written, name: `a${" ".repeat(size)}b`, recipeYield: "1 ".repeat(size / 2) })],
])("BR-11-B en elak sida låser inte läsaren: %s", (_, html) => {
  const start = performance.now();
  readRecipe(html);
  expect(performance.now() - start).toBeLessThan(2000);
});

test("BR-11-B tar bort tecken som databasen inte kan spara", () => {
  const recipe = readRecipe(page({ ...written, name: "Gry\u0000ta &#0;&#xD800;", recipeIngredient: ["2 dl ris\uD800", "1 \u{1F9C5}"] }));
  expect(recipe).toMatchObject({ title: "Gry ta", ingredients: ["2 dl ris", "1 \u{1F9C5}"] });
});
