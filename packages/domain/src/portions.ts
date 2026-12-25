/** An adult is one portion. */
const childPortions = { child_1_3: 0.4, child_4_9: 0.7, child_10_17: 1 };
export type ChildAge = keyof typeof childPortions;

export interface Eaters {
  readonly adults: number;
  /** The age of each child. */
  readonly children: readonly ChildAge[];
}

/** How many portions a dinner needs, with one decimal. A lunch box is one portion too. */
export const portionsFor = ({ adults, children }: Eaters, lunchboxes = 0): number =>
  Number(children.reduce((portions, age) => portions + childPortions[age], adults + lunchboxes).toFixed(1));
