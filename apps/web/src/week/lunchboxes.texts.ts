import type { LunchboxDish, Lunchboxes } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";

/** "1 från Lax och 3 från Chili" */
const list = new Intl.ListFormat("sv-SE");
const count = (lunchboxes: number) => `${lunchboxes} ${lunchboxes === 1 ? "matlåda" : "matlådor"}`;

const title = "Matlådor";

/** Lunch boxes are only without a dish when the week is empty, or when somebody has chosen for every dish. */
const whatToDo = (dishes: readonly LunchboxDish[]) => (dishes.length === 0 ? "Välj först recept till veckan." : `Öppna ${title} och välj en.`);

export const lunchboxesTexts = {
  title,
  count,
  summary: ({ inDish }: Lunchboxes, recipes: readonly SavedRecipe[]) =>
    list.format(recipes.filter(({ id }) => inDish.has(id)).map((recipe) => `${inDish.get(recipe.id)} från ${recipe.title}`)) || "Ingen rätt än",
  withoutDish: (lunchboxes: number, dishes: readonly LunchboxDish[]) => `${count(lunchboxes)} saknar rätt. ${whatToDo(dishes)}`,
};
