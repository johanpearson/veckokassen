import { readdirSync, readFileSync } from "node:fs";
import { readRecipe } from "./read-recipe.ts";

const folder = new URL("./", import.meta.url);

/** Every recipe in the Markdown files here. */
export const starterRecipes = readdirSync(folder)
  .filter((file) => file.endsWith(".md"))
  .sort()
  .flatMap((file) => readFileSync(new URL(file, folder), "utf8").split(/^## /mu).slice(1).map(readRecipe));
