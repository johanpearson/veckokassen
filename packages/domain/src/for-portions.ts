interface RecipeAmounts<Row> {
  readonly servings: number;
  /** With amounts for all the servings. */
  readonly ingredients: readonly Row[];
}

/** The recipe's rows, with amounts for as many portions as are needed. Rows without an amount stay as they are. */
export const forPortions = <Row extends object>({ servings, ingredients }: RecipeAmounts<Row>, portions: number): readonly Row[] =>
  ingredients.map((row) => ("amount" in row && typeof row.amount === "number" ? { ...row, amount: (row.amount * portions) / servings } : row));
