import type { Link } from "./ware-links";

/** Only what is new, or an old answer on this phone could replace what someone else in the household has linked. What the app has linked is nobody's answer until someone changes it. */
export const toSave = (before: readonly Link[], after: readonly Link[]) =>
  after.filter(({ product, isReviewed, isAutomatic }, index) => product !== undefined && ((!isReviewed && !isAutomatic) || product !== before[index]?.product));
