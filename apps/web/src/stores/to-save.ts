import type { Link } from "./ware-links";

/** Only what is new, or an old answer on this phone could replace what someone else in the household has linked. */
export const toSave = (before: readonly Link[], after: readonly Link[]) =>
  after.filter(({ product, isReviewed }, index) => product !== undefined && (!isReviewed || product !== before[index]?.product));
