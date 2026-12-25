import type { LunchboxDish, Lunchboxes } from "@veckokassen/domain";
import { tagsTexts } from "../recipes/tags.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";

/** "1 från Lax och 3 från Chili" */
const list = new Intl.ListFormat("sv-SE");
const count = (lunchboxes: number) => `${lunchboxes} ${lunchboxes === 1 ? "matlåda" : "matlådor"}`;

const title = "Matlådor";

function whatToDo(dishes: readonly LunchboxDish[]): string {
  if (dishes.length === 0) return "Välj först recept till veckan.";
  if (dishes.some(({ isSuitable }) => isSuitable)) return `Öppna ${title} och välj en.`;
  return `Ingen vald rätt är märkt ${tagsTexts.names.matlåda}. Byt en rätt, eller öppna ${title} och välj en ändå.`;
}

export const lunchboxesTexts = {
  title,
  count,
  summary: ({ inDish }: Lunchboxes, recipes: readonly SavedRecipe[]) =>
    list.format(recipes.filter(({ id }) => inDish.has(id)).map((recipe) => `${inDish.get(recipe.id)} från ${recipe.title}`)) || "Ingen rätt än",
  withoutDish: (lunchboxes: number, dishes: readonly LunchboxDish[]) => `${count(lunchboxes)} saknar rätt. ${whatToDo(dishes)}`,
};
