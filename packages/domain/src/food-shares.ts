import type { FoodType } from "./food-types.ts";
import type { Tagged } from "./frequency.ts";
import { isFoodType } from "./tag-choice.ts";

export const foodGroups = ["fisk", "vego", "kyckling", "kött"] as const;
export type FoodGroup = (typeof foodGroups)[number];

const groupOf: Readonly<Record<FoodType, FoodGroup>> = { fisk: "fisk", vego: "vego", kyckling: "kyckling", nöt: "kött", fläsk: "kött", annat: "kött" };
const groupsIn = ({ tags }: Tagged): ReadonlySet<FoodGroup> => new Set(tags.filter(isFoodType).map((type) => groupOf[type]));

export interface FoodShares {
  /** Empty when no dish has a known kind of food. */
  readonly shares: readonly { readonly group: FoodGroup; readonly percent: number }[];
  /** Dishes that are not in the shares, since nobody knows what they contain. */
  readonly unsure: number;
}

/** A dish with fish and chicken is half of each. */
export function foodShares(dishes: readonly Tagged[]): FoodShares {
  const known = dishes.map(groupsIn).filter(({ size }) => size > 0);
  const unsure = dishes.length - known.length;
  if (known.length === 0) return { shares: [], unsure };
  const countOf = (group: FoodGroup) => known.reduce((sum, groups) => sum + (groups.has(group) ? 1 / groups.size : 0), 0);
  // Rounded at the borders between the groups, so that they are always 100 together.
  const borderAfter = (index: number) => Math.round((100 * foodGroups.slice(0, index + 1).reduce((sum, group) => sum + countOf(group), 0)) / known.length);
  return { shares: foodGroups.map((group, index) => ({ group, percent: borderAfter(index) - borderAfter(index - 1) })), unsure };
}
