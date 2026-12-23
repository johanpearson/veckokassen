import type { ImportedIngredient, ImportedRecipe } from "./import-recipe";

export const importedTexts = {
  title: "Stämmer det här?",
  noTitle: "Titel saknas",
  minutes: ({ minutes }: ImportedRecipe) => (minutes === null ? "Tid saknas" : `${minutes} min`),
  servings: ({ servings }: ImportedRecipe) => (servings === null ? "Portioner saknas" : `${servings} ${servings === 1 ? "portion" : "portioner"}`),
  ingredients: "Ingredienser",
  allClear: "Alla rader gick att tolka.",
  unsureRows: (count: number) => (count === 1 ? "1 rad är osäker. Den är märkt i listan." : `${count} rader är osäkra. De är märkta i listan.`),
  unsure: "Osäker",
  written: ({ original }: ImportedIngredient) => `På sidan: ${original}`,
  notSaved: "Receptet sparas inte än. Snart går det att rätta och spara.",
  back: "Hämta ett annat recept",
};
