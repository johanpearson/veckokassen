import type { ReceptApiProblem } from "../recipes/receptapi";
import { receptApiTexts } from "../recipes/receptapi.texts";

export const moreTexts = {
  findMore: "Hitta fler på nätet",
  asking: "Letar recept på nätet. Det tar ungefär tio sekunder.",
  answer: (found: readonly string[], problem: ReceptApiProblem) => (found.length === 0 ? receptApiTexts.problems[problem] : `${found.length === 1 ? "Ett nytt recept" : `${found.length} nya recept`} ligger sist bland förslagen.`),
};
