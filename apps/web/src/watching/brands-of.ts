import type { ShownWare } from "./shown-wares";

/** Those that the searches gave, once each however they are written, and the chosen one even if it is no longer there. */
export function brandsOf({ links, onlyBrand }: Pick<ShownWare, "links" | "onlyBrand">): string[] {
  const all = [...links.flatMap(({ hits }) => hits.map(({ brand }) => brand)), onlyBrand].filter((brand) => brand !== null);
  return [...new Map(all.map((brand) => [brand.toLowerCase(), brand])).values()].sort((a, b) => a.localeCompare(b, "sv"));
}
