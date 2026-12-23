import { type Food, foodNamed, isCoconutSauce, type PlateForm, type PlatePalette } from "./plate-foods";

export type { PlateForm, PlatePalette };

export interface PlateIngredient {
  readonly name: string;
  readonly grams: number;
}

export type PlatePlace = "centre" | "around" | "right" | "left" | "below" | "top";

export interface Plate {
  readonly palette: PlatePalette;
  /** In drawing order, the bottom one first. */
  readonly parts: readonly { readonly form: PlateForm; readonly place: PlatePlace }[];
}

type Portion = Food & { readonly name: string; readonly grams: number };

/** A smaller share of the recipe is a seasoning, not something you see on the plate. */
const minSideShare = 0.07;

/** Chooses what to draw for a recipe. The same ingredients give the same plate in any order. */
export function plateFor(ingredients: readonly PlateIngredient[]): Plate {
  const portions = visiblePortions(ingredients);
  const withRole = (role: Food["role"]) => portions.filter((portion) => portion.role === role);

  const bed = withRole("bed").slice(0, 1);
  const main = [...withRole("protein"), ...withRole("side")].slice(0, 1);
  const sides = portions.filter(({ role }) => role === "protein" || role === "side").filter((portion) => !main.includes(portion));
  const inCoconut = ingredients.some(({ name }) => isCoconutSauce(name));
  return {
    palette: inCoconut ? "curry" : ([...main, ...bed][0]?.palette ?? "neutral"),
    parts: arrange({ bed, main, sides: sides.slice(0, 2), garnishes: withRole("garnish") }),
  };
}

/** Largest first, without the ones too small to see. */
function visiblePortions(ingredients: readonly PlateIngredient[]): Portion[] {
  const total = ingredients.reduce((sum, { grams }) => sum + grams, 0);
  return portionPerForm(ingredients)
    .filter(({ role, grams }) => role !== "side" || grams >= total * minSideShare)
    .sort((a, b) => b.grams - a.grams || (a.name < b.name ? -1 : 1));
}

/** Unknown ingredients stay apart, since they are different things. */
function portionPerForm(ingredients: readonly PlateIngredient[]): Portion[] {
  const portions = new Map<string, Portion>();
  for (const { name, grams } of ingredients) {
    const food = foodNamed(name);
    if (!food) continue;
    const key = food.form === "unknown" ? name : food.form;
    portions.set(key, { ...food, name: key, grams: grams + (portions.get(key)?.grams ?? 0) });
  }
  return [...portions.values()];
}

function arrange({ bed, main, sides, garnishes }: Record<"bed" | "main" | "sides" | "garnishes", Portion[]>): Plate["parts"] {
  const mixed = canMix({ bed, main, sides });
  const mainPlace = mixed ? "centre" : "right";
  const beside = mixed ? (["around"] as const) : (["left", "below"] as const);
  // Beside a fillet there is no room for a spoonful of cream.
  const shown = garnishes.filter(({ form }) => mixed || form !== "cream").slice(0, 2);
  return [
    ...bed.map(({ form }) => ({ form, place: "centre" }) as const),
    ...beside.flatMap((place, index) => sides.slice(index, index + 1).map(({ form }) => ({ form, place }))),
    ...main.map(({ form }) => ({ form, place: mainPlace }) as const),
    ...shown.map(({ form }) => ({ form, place: form === "citrus" ? "top" : mainPlace }) as const),
  ];
}

/** Small pieces are mixed over the whole plate. Anything else gets a place of its own. */
function canMix({ bed, main, sides }: Record<"bed" | "main" | "sides", Portion[]>): boolean {
  const base = bed.length > 0 || main.every(({ loose }) => loose);
  return sides.length === 0 || (sides.length === 1 && base && sides.every(({ loose }) => loose));
}
