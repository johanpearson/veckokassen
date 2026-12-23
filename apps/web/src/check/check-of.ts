import type { CheckedRow } from "./rows-to-check";
import type { Check } from "./sample";

export const checkOf = (rows: readonly CheckedRow[]): Check => ({
  total: rows.length,
  unsure: rows.filter(({ interpretation }) => !interpretation).length,
  wrong: rows.filter(({ isWrong }) => isWrong).map(({ original }) => original),
});
