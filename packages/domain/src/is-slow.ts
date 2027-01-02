import type { RecipeTag } from "./recipe-tags.ts";

export const isSlow = ({ tags }: { readonly tags: readonly RecipeTag[] }) => tags.includes("långkok");
