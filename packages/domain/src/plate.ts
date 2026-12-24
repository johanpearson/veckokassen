import { dishFor, type PlateBase } from "./plate-dish.ts";
import type { PlateForm, PlateIngredient, PlatePalette } from "./plate-foods.ts";
import { layouts, type PlatePart, type PlatePlace, withRoles } from "./plate-layout.ts";
import { type PlateRecipe, visiblePortions } from "./plate-portions.ts";
import { type PlateSauce, sauceFor } from "./plate-sauce.ts";

export type { PlateBase, PlateForm, PlateIngredient, PlatePalette, PlatePart, PlatePlace, PlateRecipe, PlateSauce };

export interface Plate {
  readonly palette: PlatePalette;
  /** Fills the plate. */
  readonly sauce?: PlateSauce;
  readonly base?: PlateBase;
  /** In drawing order, the bottom one first. */
  readonly parts: readonly PlatePart[];
}

/** Chooses what to draw for a recipe. The same recipe gives the same plate with the ingredients in any order. */
export function plateFor(recipe: PlateRecipe): Plate {
  const { title, ingredients } = recipe;
  const dish = dishFor(title, ingredients);
  const portions = visiblePortions(recipe);
  const colored = [...withRoles(portions, "protein"), ...portions].find(({ palette }) => palette !== "neutral");
  return {
    palette: colored?.palette ?? "neutral",
    ...(dish.kind === "wet" && { sauce: sauceFor(title, ingredients) }),
    ...(dish.kind === "base" && { base: dish.base }),
    parts: layouts[dish.kind](portions, dish),
  };
}
