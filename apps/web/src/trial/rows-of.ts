import { type CheckedRow, rowsToCheck } from "../check/rows-to-check";
import type { Trial } from "./try-receptapi";

/** One list per recipe. */
export const rowsOf = ({ recipes }: Trial): readonly (readonly CheckedRow[])[] =>
  recipes.map(({ rows }) => rowsToCheck({ ingredients: rows.map((original) => ({ original })), check: undefined }));
