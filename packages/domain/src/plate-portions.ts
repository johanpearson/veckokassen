import { cookedAs, type Food, foodFor, type PlateIngredient } from "./plate-foods.ts";

export interface PlateRecipe {
  readonly title: string;
  readonly ingredients: readonly PlateIngredient[];
}

export type Portion = Food & {
  readonly name: string;
  readonly grams: number;
  /** What the title names is always shown. */
  readonly isNamed: boolean;
};

/** A smaller share of the recipe is a seasoning, not something you see on the plate. */
const minShare = 0.05;

/** What the title names first, then the largest, without the ones too small to see. */
export function visiblePortions(recipe: PlateRecipe): Portion[] {
  const minGrams = minShare * recipe.ingredients.reduce((sum, { grams }) => sum + grams, 0);
  const visible = portionPerForm(recipe).filter(({ role, grams, isNamed }) => role === "garnish" || isNamed || grams >= minGrams);
  const known = visible.filter(({ form }) => form !== "unknown");
  return (known.length > 0 ? known : visible).sort(
    (a, b) => Number(b.isNamed) - Number(a.isNamed) || b.grams - a.grams || (a.name < b.name ? -1 : 1),
  );
}

/** Unknown ingredients stay apart, since they are different things. */
function portionPerForm({ title, ingredients }: PlateRecipe): Portion[] {
  const portions = new Map<string, Portion>();
  for (const ingredient of ingredients) {
    const raw = foodFor(ingredient);
    if (!raw) continue;
    const food = cookedAs(raw, title);
    const name = food.form === "unknown" ? ingredient.name : food.form;
    portions.set(name, { ...food, name, grams: ingredient.grams + (portions.get(name)?.grams ?? 0), isNamed: food.inTitle?.test(title) === true });
  }
  return [...portions.values()];
}
