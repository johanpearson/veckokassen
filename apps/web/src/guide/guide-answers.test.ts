import { expect, test } from "vitest";
import { type GuideAnswers, leftToAnswer } from "./guide-answers";

const nothing: GuideAnswers = { guide: "left", noAllergies: false, exclusions: [], recipes: [], stores: [] };

test("BR-23-F allt som hoppades över är kvar, butiken bara med butikernas priser", () => {
  expect(leftToAnswer(nothing, true)).toEqual(["exclusions", "recipes", "stores"]);
  expect(leftToAnswer(nothing, false)).toEqual(["exclusions", "recipes"]);
});

test("BR-23-F det som är ifyllt är inte kvar", () => {
  const everything: GuideAnswers = { ...nothing, exclusions: [{ kind: "allergy", name: "fisk" }], recipes: [{}], stores: [{ chain: "ica", name: "ICA Exempel" }] };
  expect(leftToAnswer(everything, true)).toEqual([]);
  expect(leftToAnswer({ ...everything, exclusions: [], noAllergies: true }, true)).toEqual([]);
});

test("BR-23-B något ni inte gillar är inte ett svar om allergier", () => {
  expect(leftToAnswer({ ...nothing, guide: "closed", exclusions: [{ kind: "dislike", name: "koriander" }] }, true)).toEqual(["exclusions"]);
});

test("BR-23-F bara allergierna är kvar när listan är stängd", () => {
  expect(leftToAnswer({ ...nothing, guide: "closed" }, true)).toEqual(["exclusions"]);
  expect(leftToAnswer({ ...nothing, guide: "closed", noAllergies: true }, true)).toEqual([]);
});

test("BR-23-F familjen ser att allergierna är kvar medan ägaren är mitt i guiden", () => {
  expect(leftToAnswer({ ...nothing, guide: "recipes" }, true)).toEqual(["exclusions"]);
});

test("BR-23-G inget är kvar för ett hushåll från före guiden", () => {
  expect(leftToAnswer({ ...nothing, guide: null }, true)).toEqual([]);
});
