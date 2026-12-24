interface Row {
  readonly status: "clear" | "skipped" | "unsure";
}

/** An unsure row must be solved first, and without a clear row there is nothing to buy. */
export const canBeSuggested = (rows: readonly Row[]): boolean =>
  rows.some(({ status }) => status === "clear") && !rows.some(({ status }) => status === "unsure");
