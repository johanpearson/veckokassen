import { isFromReceptApi } from "../recipes/receptapi";
import { allRecipes } from "../recipes/saved-recipes";
import { itemsFor } from "../week/week-items";
import { dearerDishIn } from "../week/weekend";
import { loadPlan } from "../week/week-plan";
import { loadDishes } from "../week/week-recipes";
import { weekTexts } from "../week/week.texts";

/** Without what the household leaves out, since the list is for what is already chosen. */
export async function loadItems(week: string) {
  const [dishes, plan, recipes] = await Promise.all([loadDishes(week), loadPlan(week), allRecipes.load()]);
  if (recipes === "unreachable") return recipes;
  if (dishes === "unreachable" || plan === "unreachable") return "unreachable";
  const chosen = dishes.flatMap(({ id, day, chosen: lunchboxes }) => recipes.filter((recipe) => recipe.id === id).map((recipe) => ({ ...recipe, day, lunchboxes })));
  const itemsFromDay = weekTexts.days.map((_, index) => itemsFor({ recipes, dishes, plan, firstDay: index + 1 }).items);
  const only = dearerDishIn(plan, { recipeIds: dishes.map(({ id }) => id), dishes });
  const dearerItems = only ? itemsFor({ recipes, dishes, plan, only }).items : [];
  return { ...itemsFor({ recipes, dishes, plan }), itemsFromDay, ...(plan.priceLevel === "budget" && { budget: plan.budget, dearerItems }), lunchboxes: plan.lunchboxes, dishes: chosen, hasReceptApi: chosen.some(isFromReceptApi) };
}
