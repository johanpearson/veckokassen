import type { Dish } from "./plate-dish.ts";
import type { Food, PlateForm } from "./plate-foods.ts";
import type { Portion } from "./plate-portions.ts";

/** "mixed" is over the whole plate, "onTop" within a base, "beside" to the right of what is left, and "ring" a part of a bowl. */
export type PlatePlace = "centre" | "right" | "left" | "below" | "top" | "mixed" | "onTop" | "beside" | "ring";

export interface PlatePart {
  readonly form: PlateForm;
  readonly place: PlatePlace;
}

type Layout = (portions: readonly Portion[], dish: Dish) => PlatePart[];

export const withRoles = (portions: readonly Portion[], ...roles: readonly Food["role"][]) => portions.filter(({ role }) => roles.includes(role));
const partsAt = (place: PlatePlace, portions: readonly Portion[]): PlatePart[] => portions.map(({ form }) => ({ form, place }));

/** Everything has a part of the bowl. */
const inBowl: Layout = (portions) => [
  ...partsAt("ring", withRoles(portions, "protein", "side", "mound", "bed").slice(0, 5)),
  ...garnishesAt("centre", portions),
];

/** A crust or cheese hides all but what the title names. */
const onBase: Layout = (portions, dish) => {
  const isOpen = dish.kind === "base" && (dish.base === "tortilla" || dish.base === "pizza");
  const seen = withRoles(portions, "protein", "side").filter(({ isNamed }) => isOpen || isNamed);
  return [...partsAt("onTop", seen.slice(0, 4)), ...garnishesAt("centre", portions)];
};

/** Everything in small pieces, with the rice beside. */
const stirred: Layout = (portions) => {
  const bed = withRoles(portions, "bed").slice(0, 1);
  const mound = withRoles(portions, "mound").slice(0, 1);
  const isSauce = ({ form }: Portion) => form === "meatSauce" || (form === "lentils" && bed.length > 0);
  const all = withRoles(portions, "protein", "side");
  const hasSauce = all.some(isSauce);
  // What the title does not name is in the sauce.
  const foods = all.filter((food) => !hasSauce || isSauce(food) || food.isNamed);
  const isWhole = (food: Portion) => food.form === "egg" || isSauce(food);
  const [pieces, whole] = mound.length > 0 ? (["beside", "right"] as const) : (["mixed", "centre"] as const);
  return [
    ...partsAt("centre", bed),
    ...partsAt("left", mound),
    ...partsAt(pieces, foods.filter((food) => !isWhole(food)).slice(0, 4)),
    ...partsAt(whole, foods.filter(isWhole)),
    ...garnishesAt(whole, portions),
  ];
};

/** The meat under a bun cannot be seen. */
function withoutHidden(portions: readonly Portion[]): readonly Portion[] {
  const hasBun = portions.some(({ form }) => form === "burger");
  return withRoles(portions, "protein", "side", "mound").filter(({ form, role }) => !hasBun || form === "burger" || role !== "protein");
}

/** The meat or fish to the right, and two things beside it. */
function besideEachOther(foods: readonly Portion[]): PlatePart[] {
  const main = foods.find(({ role }) => role === "protein") ?? foods[0];
  if (!main || foods.length === 1) return partsAt("centre", foods);
  const beside = foods.filter((food) => food !== main).slice(0, 2);
  const [first, ...second] = beside.sort((a, b) => b.grams - a.grams);
  return [...partsAt("left", first ? [first] : []), ...partsAt("below", second), ...partsAt("right", [main])];
}

const apart: Layout = (portions) => {
  if (withRoles(portions, "bed").length > 0) return stirred(portions, { kind: "mixed" });
  const parts = besideEachOther(withoutHidden(portions));
  if (parts.length <= 1) return [...parts, ...garnishesAt("centre", portions)];
  // There is no room for a spoonful of cream.
  return [...parts, ...garnishesAt("right", portions.filter(({ form }) => form !== "cream"))];
};

const garnishesAt = (place: PlatePlace, portions: readonly Portion[]): PlatePart[] =>
  withRoles(portions, "garnish")
    .slice(0, 2)
    .map(({ form }) => ({ form, place: form === "citrus" ? "top" : place }));

export const layouts: Readonly<Record<Dish["kind"], Layout>> = { base: onBase, bowl: inBowl, wet: stirred, mixed: stirred, plain: apart };
