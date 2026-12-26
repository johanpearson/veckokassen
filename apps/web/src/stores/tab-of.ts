import type { Link } from "./ware-links";

export type Tab = "review" | "unlinked" | "done";

export function tabOf(links: readonly Link[]): Tab {
  const left = links.filter(({ isReviewed, isAutomatic }) => !isReviewed && !isAutomatic);
  if (left.some(({ product }) => product)) return "review";
  return left.length === links.length || left.some(({ hits }) => hits.length > 0) ? "unlinked" : "done";
}
