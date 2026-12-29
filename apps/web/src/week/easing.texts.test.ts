import type { EasedChoice } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { easingTexts } from "./easing.texts";

const fish: EasedChoice = { kind: "frequency", type: "fisk", from: 3, isAtLeast: false };
const beef: EasedChoice = { kind: "frequency", type: "nöt", from: 1, isAtLeast: true };
const coriander: EasedChoice = { kind: "dislike", name: "koriander" };
const dinners: EasedChoice = { kind: "dinners", from: 7, to: 1 };

test.each([
  [[fish], false, 'Valet "Fisk 3 gånger" begränsar mest. Om ni låter fisk vara fritt passar 11 recept.', "Låt fisk vara fritt"],
  [[beef], true, 'Bortsett från allergierna begränsar valet "Nöt minst 1 gång" mest. Om ni låter nöt vara fritt passar 11 recept.', "Låt nöt vara fritt"],
  [[coriander], false, 'Valet "Gillar inte koriander" begränsar mest. Om ni tillåter koriander passar 11 recept. Det ni inte gillar gäller alla veckor.', "Tillåt koriander"],
  [[dinners], false, 'Valet "7 middagar" begränsar mest. Om ni planerar 1 middag passar 11 recept.', "Planera 1 middag"],
  [[dinners, fish, beef], false, 'Valen "7 middagar", "Fisk 3 gånger" och "Nöt minst 1 gång" begränsar tillsammans. Om ni planerar 1 middag, låter fisk vara fritt och låter nöt vara fritt passar 11 recept.', "Lätta på de valen"],
  [[fish, beef], true, 'Bortsett från allergierna begränsar valen "Fisk 3 gånger" och "Nöt minst 1 gång" tillsammans. Om ni låter fisk vara fritt och låter nöt vara fritt passar 11 recept.', "Lätta på de valen"],
])("BR-1-D, BR-2-D säger vilket val som begränsar och hur många recept som passar utan det", (eased, hasAllergies, explanation, button) => {
  expect(easingTexts.explanation({ eased, count: 11 }, hasAllergies)).toBe(explanation);
  expect(easingTexts.ease(eased)).toBe(button);
});
