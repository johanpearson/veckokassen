import { isQuick } from "./is-quick.ts";
import type { RecipeTag, styles } from "./recipe-tags.ts";

/** Quick is counted from the time, and the others are tags. In the same order as on the start screen. The database has the same words, see supabase/migrations/20261231120000_usual_choices.sql. */
export const wishedStyles = ["snabb", "enkel", "långkok", "matlåda"] as const satisfies readonly ("snabb" | (typeof styles)[number])[];
export type WishedStyle = (typeof wishedStyles)[number];
export type StyleWishes = Readonly<Record<WishedStyle, boolean>>;

interface Styled {
  readonly minutes: number;
  readonly tags: readonly RecipeTag[];
}

/** One of them is enough. Nothing is both quick and slow. */
export const hasWishedStyle = ({ minutes, tags }: Styled, wishes: StyleWishes) =>
  wishedStyles.some((style) => wishes[style] && (style === "snabb" ? isQuick({ minutes }) : tags.includes(style)));
