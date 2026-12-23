import { expect, test } from "vitest";
import { plateFor } from "../src/index.ts";

const salmon = [
  { name: "Laxfilé", grams: 600 },
  { name: "Potatis", grams: 800 },
  { name: "Crème fraiche", grams: 200 },
  { name: "Dill", grams: 20 },
  { name: "Citron", grams: 100 },
  { name: "Gul lök", grams: 150 },
];

/** The forms on the plate, without their places. */
const forms = (...ingredients: [name: string, grams: number][]) =>
  plateFor(ingredients.map(([name, grams]) => ({ name, grams }))).parts.map((part) => part.form);

test("BR-13-A samma råvaror ger samma tallrik, oavsett ordning", () => {
  expect(plateFor(salmon.toReversed())).toEqual(plateFor(salmon));
  const tied = [
    { name: "Quinoa", grams: 100 },
    { name: "Tofu", grams: 100 },
    { name: "Potatis", grams: 100 },
    { name: "Morot", grams: 100 },
  ];
  expect(plateFor(tied.toReversed())).toEqual(plateFor(tied));
});

test("BR-13-A laxen får sin palett och varje råvara sin plats", () => {
  expect(plateFor(salmon)).toEqual({
    palette: "salmon",
    parts: [
      { form: "potato", place: "left" },
      { form: "salmon", place: "right" },
      { form: "citrus", place: "top" },
      { form: "dill", place: "right" },
    ],
  });
});

test("BR-13-A de största tillbehören syns när alla inte får plats", () => {
  expect(forms(["Torsk", 500], ["Ris", 60], ["Morötter", 300], ["Potatis", 700])).toEqual(["potato", "carrot", "cod"]);
});

test("BR-13-A samma sorts råvara räknas ihop", () => {
  expect(forms(["Kycklingfilé", 500], ["Röd paprika", 150], ["Gul paprika", 150], ["Ris", 200], ["Majs", 180])).toEqual([
    "pepper",
    "rice",
    "chicken",
  ]);
});

test("BR-13-A en nypa krydda får ingen form", () => {
  expect(forms(["Kyckling", 600], ["Spiskummin", 5])).toEqual(["chicken"]);
});

test("BR-13-A lite ägg i smeten eller en skvätt kokosmjölk tar inte över tallriken", () => {
  expect(forms(["Blandfärs", 500], ["Potatis", 800], ["Lingon", 100], ["Ägg", 60])).toEqual(["potato", "lingonberries", "meatballs"]);
  expect(forms(["Potatis", 1000], ["Morötter", 300], ["Ägg", 60])).toEqual(["carrot", "potato"]);
  expect(plateFor([{ name: "Lax", grams: 600 }, { name: "Kokosmjölk", grams: 20 }]).palette).toBe("salmon");
});

test("BR-13-A okänd råvara får en neutral form", () => {
  expect(plateFor([{ name: "Drakfrukt", grams: 300 }])).toEqual({
    palette: "neutral",
    parts: [{ form: "unknown", place: "centre" }],
  });
  expect(forms(["Lax", 500], ["Drakfrukt", 300])).toEqual(["unknown", "salmon"]);
});

test("BR-13-A pasta ligger underst och såsen i kokosgrytan färgar tallriken", () => {
  expect(plateFor([{ name: "Röda linser", grams: 300 }, { name: "Spaghetti", grams: 400 }]).parts).toEqual([
    { form: "pasta", place: "centre" },
    { form: "lentils", place: "centre" },
  ]);
  expect(plateFor([{ name: "Kyckling", grams: 500 }, { name: "Kokosmjölk", grams: 400 }]).palette).toBe("curry");
});

test("BR-13-A lösa bitar blandas runt varandra i en gryta", () => {
  const stew = { Högrev: 800, Kidneybönor: 460, "Krossade tomater": 800, "Crème fraiche": 100, Salladslök: 30 };
  const plate = plateFor(Object.entries(stew).map(([name, grams]) => ({ name, grams })));
  expect(plate.palette).toBe("beef");
  expect(plate.parts.map(({ form, place }) => `${form} ${place}`)).toEqual([
    "kidneyBeans around",
    "beef centre",
    "cream centre",
    "springOnion centre",
  ]);
});

test.each([
  ["Jordnötter", "unknown"],
  ["Kronärtskocka", "unknown"],
  ["Färsk spenat", "unknown"],
  ["Äggplanta", "unknown"],
  ["Äggnudlar", "pasta"],
  ["Kikärter", "chickpeas"],
  ["Gröna ärtor", "peas"],
  ["Sockerärtor", "unknown"],
  ["Tonfisk i vatten", "unknown"],
  ["NÖTFÄRS", "meatballs"],
  ["Färska jordgubbar", "unknown"],
  ["Fryst torskfilé", "cod"],
  ["Finhackad persilja", "herb"],
  ["Gula ärtor", "unknown"],
  ["Gröna ärter", "peas"],
  ["A\u0308gg", "egg"],
])("BR-13-A %s ritas som %s", (name, form) => {
  expect(forms([name, 300])).toEqual([form]);
});

test.each([
  "Fläskgrytbitar", "Lammgrytbitar", "Harissapasta", "Röd curry pasta", "Tomatpasta", "Pastasås", "Flax", "Laxrom",
  "Kycklingkorv", "Kycklingkrydda", "Fläskkorv", "Potatischips", "Sötpotatis", "Tomatketchup", "Ris vinäger",
  "Rotpersilja", "Mald koriander", "Sweet chili sauce", "Saft av citron", "Paprikakrydda",
  "Purjolök", "Smörbönor", "Smördeg", "Sockermajs", "Vetemjölstortilla", "Kycklingfilé i smör",
])("BR-13-A %s ritas neutralt i stället för fel", (name) => {
  expect(forms([name, 300])).toEqual(["unknown"]);
});

test.each(["Gul lök", "Vispgrädde", "Vetemjöl", "Passerade tomater", "Vatten", "Kycklingbuljong", "Olivolja", "Smör", "Vitlök"])("BR-13-A %s syns inte på tallriken", (name) => {
  expect(plateFor([{ name, grams: 500 }])).toEqual({ palette: "neutral", parts: [] });
});

test("BR-13-A en tom lista ger en tom tallrik", () => {
  expect(plateFor([])).toEqual({ palette: "neutral", parts: [] });
});

test("BR-13-A en kycklinggryta med yoghurt får ingen okänd klump", () => {
  expect(forms(["Kycklinglårfilé", 600], ["Matyoghurt", 100], ["Passerade tomater", 400], ["Vispgrädde", 200])).toEqual(["chicken"]);
});

test.each(["Turkisk yoghurt", "Matlagningsyoghurt", "Ströbröd", "Japansk soja", "Sojasås", "Flytande honung", "Ghee"])("BR-13-A %s är inkokt och syns inte", (name) => {
  expect(plateFor([{ name, grams: 100 }]).parts).toEqual([]);
});
