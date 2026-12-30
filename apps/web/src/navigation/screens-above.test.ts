import { expect, test } from "vitest";
import { screensAbove } from "./screens-above";

const recipe = "00000000-0000-4000-8000-000000000001";

test.each([
  ["allergier", [""]],
  ["planera", [""]],
  ["vara-recept", [""]],
  ["familj", [""]],
  ["dela", [""]],
  ["vecka-2020-W53/inkopslista", [""]],
  ["vecka-2020-W53", ["", "planera"]],
  [`vecka-2020-W53/${recipe}`, ["", "planera", "vecka-2020-W53"]],
  [`vecka-2020-W53/${recipe}/andra`, ["", "planera", "vecka-2020-W53", `vecka-2020-W53/${recipe}`]],
  ["vara-recept/nytt", ["", "vara-recept"]],
  [`vara-recept/${recipe}/andra`, ["", "vara-recept", `vara-recept/${recipe}`]],
  ["butiker", ["", "familj"]],
  ["standardval", ["", "familj"]],
  ["koper-ofta", ["", "familj"]],
  ["profil", ["", "familj"]],
  ["profil/losenord", ["", "familj", "profil"]],
  ["profil/sa-funkar", ["", "familj", "profil"]],
  ["profil/hushall", ["", "familj", "profil"]],
])("BR-14-A en länk rakt in till %s har Hem och skärmarna däremellan bakom sig", (path, above) => {
  expect(screensAbove(path)).toEqual(above);
});

test.each(["", "inbjudan", "nytt-hushall", "tallrikar", "styleguide", "recept/42", "vecka-hej"])("BR-14-A %j har ingenting bakom sig", (path) => {
  expect(screensAbove(path)).toEqual([]);
});
