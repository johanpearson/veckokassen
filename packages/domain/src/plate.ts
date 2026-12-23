import { type Food, foodFor, isCoconutSauce, type PlateForm, type PlateIngredient, type PlatePalette } from "./plate-foods.ts";

export type { PlateForm, PlateIngredient, PlatePalette };

export type PlatePlace = "centre" | "around" | "right" | "left" | "below" | "top";

export interface Plate {
  readonly palette: PlatePalette;
  /** In drawing order, the bottom one first. */
  readonly parts: readonly { readonly form: PlateForm; readonly place: PlatePlace }[];
}

type Portion = Food & { readonly name: string; readonly grams: number };

/** A smaller share of the recipe is a seasoning, not something you see on the plate. */
const minShare = 0.05;

/** Chooses what to draw for a recipe. The same ingredients give the same plate in any order. */
export function plateFor(ingredients: readonly PlateIngredient[]): Plate {
  const portions = visiblePortions(ingredients);
  const withRole = (role: Food["role"]) => portions.filter((portion) => portion.role === role);

  const bed = withRole("bed").slice(0, 1);
  const main = [...withRole("protein"), ...withRole("side")].slice(0, 1);
  const sides = portions.filter(({ role }) => role === "protein" || role === "side").filter((portion) => !main.includes(portion));
  const inCoconut = ingredients.some((ingredient) => isCoconutSauce(ingredient) && ingredient.grams >= leastVisible(ingredients));
  return {
    palette: inCoconut ? "curry" : ([...main, ...bed][0]?.palette ?? "neutral"),
    parts: arrange({ bed, main, sides: sides.slice(0, 2), garnishes: withRole("garnish") }),
  };
}

const leastVisible = (ingredients: readonly PlateIngredient[]) => minShare * ingredients.reduce((sum, { grams }) => sum + grams, 0);

/** Largest first, without the ones too small to see. */
function visiblePortions(ingredients: readonly PlateIngredient[]): Portion[] {
  const minGrams = leastVisible(ingredients);
  return portionPerForm(ingredients)
    .filter(({ role, grams }) => role === "garnish" || grams >= minGrams)
    .sort((a, b) => b.grams - a.grams || (a.name < b.name ? -1 : 1));
}

/** Unknown ingredients stay apart, since they are different things. */
function portionPerForm(ingredients: readonly PlateIngredient[]): Portion[] {
  const portions = new Map<string, Portion>();
  for (const ingredient of ingredients) {
    const food = foodFor(ingredient);
    if (!food) continue;
    const { name, grams } = ingredient;
    const key = food.form === "unknown" ? name : food.form;
    portions.set(key, { ...food, name: key, grams: grams + (portions.get(key)?.grams ?? 0) });
  }
  return [...portions.values()];
}

function arrange({ bed, main, sides, garnishes }: Record<"bed" | "main" | "sides" | "garnishes", Portion[]>): Plate["parts"] {
  const mixed = canMix({ bed, main, sides });
  const mainPlace = mixed ? "centre" : "right";
  const [firstSide, secondSide] = mixed ? (["around", "around"] as const) : (["left", "below"] as const);
  // Beside a fillet there is no room for a spoonful of cream.
  const shown = garnishes.filter(({ form }) => mixed || form !== "cream").slice(0, 2);
  return [
    ...bed.map(({ form }) => ({ form, place: "centre" }) as const),
    ...sides.map(({ form }, index) => ({ form, place: index === 0 ? firstSide : secondSide })),
    ...main.map(({ form }) => ({ form, place: mainPlace }) as const),
    ...shown.map(({ form }) => ({ form, place: form === "citrus" ? "top" : mainPlace }) as const),
  ];
}

/** Small pieces are mixed over the whole plate. Anything else gets a place of its own. */
function canMix({ bed, main, sides }: Record<"bed" | "main" | "sides", Portion[]>): boolean {
  const base = bed.length > 0 || main.every(({ loose }) => loose);
  return sides.length === 0 || (sides.length === 1 && base && sides.every(({ loose }) => loose));
}
