import { isCheckedNow } from "./check-of";
import type { CheckedRecipe } from "./sample";

const enough = 95;
const sum = (numbers: readonly number[]) => numbers.reduce((total, number) => total + number, 0);

export function resultOf(recipes: readonly CheckedRecipe[]) {
  const checks = recipes.filter(isCheckedNow).flatMap(({ check }) => check ?? []);
  const total = sum(checks.map((check) => check.total));
  const unsure = sum(checks.map((check) => check.unsure));
  const wrong = sum(checks.map((check) => check.wrong.length));
  // Rounded down, so that it never says 95 percent when it is less.
  const percent = total > 0 ? Math.floor((100 * (total - unsure - wrong)) / total) : undefined;
  return { recipes: recipes.length, done: checks.length, percent, unsure, wrong, isEnough: checks.length === recipes.length && (percent ?? 0) >= enough };
}
