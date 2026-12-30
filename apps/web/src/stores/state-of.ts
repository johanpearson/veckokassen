import type { Link } from "./ware-links";

/** "suggested": one press approves. "unlinked": the household has to choose. */
export type LinkState = "suggested" | "unlinked" | "done";

export function stateOf(links: readonly Link[]): LinkState {
  const left = links.filter(({ isReviewed, isAutomatic }) => !isReviewed && !isAutomatic);
  if (left.some(({ product }) => product)) return "suggested";
  return left.length === links.length || left.some(({ hits }) => hits.length > 0) ? "unlinked" : "done";
}
