import type { ShoppingItem } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { RecipeRow } from "../recipes/saved-recipes";
import type { ListRow } from "../shopping/list-rows";
import type { HomeDish } from "./home-dishes";
import { missingTonight } from "./missing-tonight";

const rows = (...items: string[]) => items.map((item): RecipeRow => ({ status: "clear", original: item, item, amount: 100, unit: "g" }));
const dish = (...ingredients: RecipeRow[]): HomeDish => ({ id: "", title: "", minutes: 20, servings: 2, url: null, householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", tags: [], ingredients, day: null });
const wares = (...names: string[]) => names.map((name): ShoppingItem => ({ name, group: "other", quantities: [], hasUnmeasured: false }));
const left = (...names: string[]) => wares(...names).map((item): ListRow => ({ key: item.name, item, isChecked: false, recipe: item, own: [] }));

const salmon = dish(...rows("laxfilé", "potatis", "citron"));
const pasta = dish(...rows("pasta", "citron"));
const items = wares("laxfilé", "potatis", "citron", "pasta");

test("BR-14-B räknar bara varor till kvällens rätt som är kvar att handla", () => {
  const week = { items, dishes: [salmon, pasta], tonight: salmon };
  expect(missingTonight({ ...week, left: left("laxfilé", "potatis", "citron", "pasta") })).toBe(3);
  expect(missingTonight({ ...week, left: left("citron", "pasta") })).toBe(1);
  expect(missingTonight({ ...week, left: left("pasta") })).toBe(0);
  // The household has written more of it than the recipe needs.
  expect(missingTonight({ ...week, left: left("citron").map((row) => ({ ...row, recipe: undefined })) })).toBe(0);
});

test("BR-14-B ett alternativ räknas under det namn som det har på listan", () => {
  const sauce = dish(...rows("smör eller margarin"));
  const cake = dish(...rows("smör"));
  expect(missingTonight({ items: wares("smör"), dishes: [sauce, cake], tonight: sauce, left: left("smör") })).toBe(1);
});

test("BR-14-B säger inget antal när rätten är nyare än listan eller har en osäker rad", () => {
  const soup = dish(...rows("linser"));
  expect(missingTonight({ items, dishes: [soup, pasta], tonight: soup, left: [] })).toBeUndefined();
  const unsure = dish(...rows("citron"), { status: "unsure", original: "en skvätt av det goda" });
  expect(missingTonight({ items, dishes: [unsure], tonight: unsure, left: [] })).toBeUndefined();
});
