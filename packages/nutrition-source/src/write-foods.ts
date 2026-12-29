// npm run foods
// Run by hand after a change in packages/domain/src/nutrition-wares.ts or rough-nutrition-wares.ts, never on a schedule. Takes a few minutes.
import { writeFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { foodNumbersIn, roughWareTable, wareTable } from "@veckokassen/domain";
import { fetchFoods } from "./livsmedelsverket.ts";

const foods = await fetchFoods(foodNumbersIn({ wares: `${wareTable.trim()}\n${roughWareTable.trim()}` }), { fetch, wait: () => pause(500) });
writeFileSync(
  new URL("../../domain/src/foods.ts", import.meta.url),
  `/**
 * Written by \`npm run foods\`, never by hand. From Livsmedelsverket's food database, under CC BY 4.0
 * (https://creativecommons.org/licenses/by/4.0/). We have only picked out these values, see docs/sources/livsmedelsverket.md.
 *
 *   number | name | when it was last changed | then per 100 g that can be eaten: kcal | protein | fat | carbohydrates | fiber, in grams | percent of waste, such as peel
 */
export const foodTable = \`
${foods}
\`;
`,
);
